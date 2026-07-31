import json
import re
import demjson3

def extract_json(text: str) -> dict:
    """
    Extract and parse the first valid JSON object from LLM output.
    Uses demjson3 to auto-fix malformed JSON (like unescaped quotes).
    """
    try:
        # First try standard json (it's faster)
        return json.loads(text)
    except json.JSONDecodeError:
        # Look for either a JSON object {...} or a JSON array [...]
        match_obj = re.search(r"\{[\s\S]*\}", text)
        match_arr = re.search(r"\[[\s\S]*\]", text)
        
        # Pick whatever matches and appears first/is larger
        if not match_obj and not match_arr:
            raise ValueError("No JSON object or array found in LLM output")
            
        raw_json = match_arr.group() if (match_arr and (not match_obj or text.find('[') < text.find('{'))) else match_obj.group()
        
        try:
            return json.loads(raw_json)
        except json.JSONDecodeError:
            # If standard JSON still fails due to unescaped quotes or missing commas,
            # use demjson3 to parse and auto-correct the malformed JSON.
            try:
                # demjson3 is much more lenient and can fix broken LLM outputs
                return demjson3.decode(raw_json)
            except demjson3.JSONDecodeError as e:
                raise ValueError(f"Failed to parse JSON even with demjson3. Error: {e}\nRaw output: {raw_json[:200]}")
