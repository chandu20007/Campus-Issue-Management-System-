import axios from "axios";

// Robust key lookup: prefer Vite's import.meta.env (when bundled), but fall back to process.env
// so this module can be imported and tested in Node during development.
const _env = (typeof import.meta !== 'undefined' && import.meta.env) ? import.meta.env : (typeof process !== 'undefined' ? process.env : {});
const KEY = (_env && (_env.VITE_GEMINI_API_KEY || _env.VITE_OPENAI_KEY || _env.VITE_OPENAI_KEY)) || null;

// Canonical departments (matches seeded departments in backend)
const DEPARTMENTS = [
  'IT Support',
  'Hostel',
  'Academics',
  'Security',
  'Transport',
  'Library',
  'Sports',
  'Administration',
  'Health Center',
];
const DEPARTMENTS_STRING = DEPARTMENTS.join(', ');

// 🔹 Enhanced Heuristic Categorizer (used if AI key missing or fails)
const heuristicCategorize = (description) => {
  const text = (description || '').toLowerCase();
  let department = 'Others';

  if (text.match(/wifi|wi-?fi|internet|network|server|computer|printer/)) department = 'IT Support';
  // Prioritize Transport keywords early so 'bus' / 'shuttle' match before more generic tokens
  else if (text.match(/\bbus\b|\btransport\b|\bshuttle\b|\bvan\b|\bvehicle\b|\bdriver\b/)) department = 'Transport';
  else if (text.match(/water|plumb|toilet|washroom|tap|leak|light|fan|electric|lift|maintenance|repair/)) department = 'Maintenance';
  else if (text.match(/hostel|dorm|room|accommodation|warden|laundry|bed|cleaning/)) department = 'Hostel';
  else if (text.match(/exam|class|lecture|faculty|course|marks|syllabus|attendance/)) department = 'Academics';
  // note: 'Mess' department removed from canonical list — map food/mess keywords to 'Others'
  else if (text.match(/mess|food|canteen|breakfast|lunch|dinner|hygiene/)) department = 'Others';
  else if (text.match(/security|guard|theft|safety|unauthorized|intrusion/)) department = 'Security';
  else if (text.match(/bus|transport|shuttle|van|vehicle|driver/)) department = 'Transport';
  else if (text.match(/library|book|return|fine|reading room/)) department = 'Library';
  else if (text.match(/sports|ground|gym|coach|equipment|tournament/)) department = 'Sports';
  else if (text.match(/admin|office|fee|scholarship|id card|document|certificate/)) department = 'Administration';
  else if (text.match(/hospital|clinic|doctor|nurse|health|medical|first aid/)) department = 'Health Center';

  let priority = 'Medium';
  if (text.match(/urgent|immediately|asap|critical|not working|\bdown\b|danger|accident|fire/)) priority = 'High';
  else if (text.match(/\b(minor|low)\b/)) priority = 'Low';

  return { department, priority };
};


// 🔹 Main Categorizer with AI + Fallback
export const categorizeComplaint = async (description) => {
  if (!KEY) {
    console.warn("No AI key configured — using heuristic categorizer");
    return heuristicCategorize(description);
  }

  try {
   const prompt = `
You are a professional AI assistant for a Campus Complaint Management System.

Your job:
1. Read the complaint carefully.
2. Categorize it into EXACTLY ONE department from this list:
  [${DEPARTMENTS_STRING}].
3. Assign a priority as one of:
  [High, Medium, Low].

Return your answer STRICTLY as a JSON object with keys:
{"department": "...", "priority": "..."}

Complaint:
"${description}"

Only return the JSON. No explanation, no extra text.
`;

    const res = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${KEY}`,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      },
      { headers: { "Content-Type": "application/json" } }
    );

    const aiText = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    console.log("Raw AI Response:", aiText);

    // Extract only JSON if any extra text comes
    let jsonText = aiText;
    if (aiText) {
      const match = aiText.match(/\{[\s\S]*\}/m);
      if (match) jsonText = match[0];
    }

    const output = JSON.parse(jsonText);

    // Extract and normalize AI outputs
    let aiDept = (output.department || '').trim();
    let aiPriority = (output.priority || 'Medium').trim();

    // If AI suggests a department not in our canonical list, fall back to heuristic
    if (!DEPARTMENTS.includes(aiDept)) {
      console.warn(`AI returned unknown department: "${aiDept}" — falling back to heuristic categorizer.`);
      const fallback = heuristicCategorize(description);
      // Ensure fallback department is canonical; if not, set to 'Others'
      const finalDept = DEPARTMENTS.includes(fallback.department) ? fallback.department : 'Others';
      const finalPriority = fallback.priority || 'Medium';
      return { department: finalDept, priority: finalPriority };
    }

    return { department: aiDept, priority: aiPriority };
  } catch (err) {
    console.error("AI categorization error:", err);
    const fallback = heuristicCategorize(description);
    return fallback;
  }
};
