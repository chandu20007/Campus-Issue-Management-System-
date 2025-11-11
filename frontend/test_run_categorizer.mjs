import { categorizeComplaint } from './src/services/aiCategorizer.js';

(async () => {
  const complaint = `Shuttle Bus Not Arriving on Time\nThe college shuttle bus service has been consistently delayed for the past week. The bus scheduled to arrive at 8:30 AM is reaching around 9:00 AM or sometimes even later. This is causing many students to be late for their first lecture. The delay is becoming a serious inconvenience for students who rely on the shuttle for daily travel. Please look into the issue and ensure the buses follow the proper timetable.`;

  console.log('Running categorizeComplaint for manual test...');
  try {
    const result = await categorizeComplaint(complaint);
    // Basic assertions: result should be an object with department and priority only
    const ok = result && typeof result === 'object' && 'department' in result && 'priority' in result && !('summary' in result);
    console.log('Result:', result);
    if (ok) console.log('Test PASS: returned object has department and priority and no summary');
    else console.error('Test FAIL: unexpected result shape — expected {department, priority}');
  } catch (err) {
    console.error('Error running categorizeComplaint:', err);
  }
})();
