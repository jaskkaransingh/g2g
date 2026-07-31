const idea = { "title": "Test", "tech_stack": ["React"], "description": "A test project" };

async function testFetch() {
    console.log("Fetching http://127.0.0.1:8000/api/project-boilerplate...");
    try {
        const res = await fetch('http://127.0.0.1:8000/api/project-boilerplate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ project_idea: idea })
        });

        console.log("Status:", res.status, res.statusText);

        if (!res.ok) {
            const errText = await res.text();
            console.error("HTTP Error:", errText);
            return;
        }

        const data = await res.json();
        console.log("Keys in response:", Object.keys(data));

        if (data.fileTree) {
            console.log("SUCCESS! Found fileTree array with length:", data.fileTree.length);
        } else {
            console.error("FAILURE! data.fileTree is missing. Actual data:", data);
        }
    } catch (err) {
        console.error("Fetch Exception:", err);
    }
}

testFetch();
