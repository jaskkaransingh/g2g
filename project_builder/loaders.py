import os
import shutil
import tempfile
import subprocess
from langchain_core.documents import Document
from pathlib import Path

class RepoLoader:
    def __init__(self, repo_url: str):
        self.repo_url = repo_url
        self.temp_dir = tempfile.mkdtemp()

    def clone_repo(self):
        """Clones the repository to a temporary directory."""
        # git clone REQUIRES the target directory to be empty/non-existent.
        # We use a subfolder inside temp_dir so it is always fresh.
        self.clone_dir = os.path.join(self.temp_dir, 'repo')
        print(f"Cloning {self.repo_url} to {self.clone_dir}...")
        try:
            subprocess.run(
                ["git", "clone", "--depth", "1", self.repo_url, self.clone_dir],
                check=True,
                capture_output=True,
                timeout=120  # 2-minute timeout for large repos
            )
            return self.clone_dir
        except subprocess.TimeoutExpired:
            self.cleanup()
            raise Exception("Repository clone timed out. Try a smaller or faster repository.")
        except subprocess.CalledProcessError as e:
            stderr = e.stderr.decode('utf-8', errors='replace')
            print(f"Error cloning repository: {stderr}")
            self.cleanup()
            raise Exception(f"Failed to clone repository. Make sure the URL is public and valid. Detail: {stderr[:200]}")


    def load_code(self):
        """Loads code files from the cloned repository, limiting size."""
        # Use clone_dir if set, otherwise fall back to temp_dir
        base_dir = getattr(self, 'clone_dir', self.temp_dir)
        print(f"Loading code files from {base_dir}...")
        extensions = [".py", ".js", ".ts", ".html", ".css", ".md", ".txt"]
        docs = []
        max_files_per_ext = 30 # Limit size to prevent hangs
        
        base_path = Path(base_dir)
        exclude_dirs = {"node_modules", "dist", "build", "vendor", ".git", ".next"}

        for ext in extensions:
            print(f"Searching for *{ext} files...")
            count = 0
            for file_path in base_path.rglob(f"*{ext}"):
                # Skip excluded directories
                if any(part in exclude_dirs for part in file_path.parts):
                    continue
                
                try:
                    content = file_path.read_text(encoding="utf-8")
                    docs.append(Document(page_content=content, metadata={"source": str(file_path)}))
                    count += 1
                except Exception:
                    pass # Skip unreadable files silently
                
                if count >= max_files_per_ext:
                    break
            
            print(f"Found {count} files with {ext} extension.")
            
        print(f"Total documents loaded (capped): {len(docs)}")
        return docs
        
        print(f"Total documents loaded: {len(docs)}")
        return docs

    def cleanup(self):
        """Deletes the temporary directory."""
        if os.path.exists(self.temp_dir):
            def on_error(func, path, exc_info):
                import stat
                if not os.access(path, os.W_OK):
                    os.chmod(path, stat.S_IWUSR)
                    func(path)
            shutil.rmtree(self.temp_dir, onerror=on_error)
            print(f"Cleaned up {self.temp_dir}")
