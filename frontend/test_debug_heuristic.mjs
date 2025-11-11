const description = `Shuttle Bus Not Arriving on Time\nThe college shuttle bus service has been consistently delayed for the past week. The bus scheduled to arrive at 8:30 AM is reaching around 9:00 AM or sometimes even later. This is causing many students to be late for their first lecture. The delay is becoming a serious inconvenience for students who rely on the shuttle for daily travel. Please look into the issue and ensure the buses follow the proper timetable.`;

const text = description.toLowerCase();
const patterns = [
  ['IT Support', /wifi|wi-?fi|internet|network|server|computer|printer/],
  ['Maintenance', /water|plumb|toilet|washroom|tap|leak|light|fan|ac|electric|lift|maintenance|repair/],
  ['Hostel', /hostel|dorm|room|accommodation|warden|laundry|bed|cleaning/],
  ['Academics', /exam|class|lecture|faculty|course|marks|syllabus|attendance/],
  ['Mess->Others', /mess|food|canteen|breakfast|lunch|dinner|hygiene/],
  ['Security', /security|guard|theft|safety|unauthorized|intrusion/],
  ['Transport', /bus|transport|shuttle|van|vehicle|driver/],
  ['Library', /library|book|issue|return|fine|reading room/],
  ['Sports', /sports|ground|gym|coach|equipment|tournament/],
  ['Administration', /admin|office|fee|scholarship|id card|document|certificate/],
  ['Health Center', /hospital|clinic|doctor|nurse|health|medical|first aid/]
];

console.log('Text:', text);
for (const [name, regex] of patterns) {
  console.log(name, '=>', regex.test(text));
}

// Also run the heuristicCategorize from the module
// Show which individual maintenance/library tokens match
const maintenanceTokens = ['water','plumb','toilet','washroom','tap','leak','light','fan','ac','electric','lift','maintenance','repair'];
console.log('\nMaintenance token matches:');
for (const t of maintenanceTokens) {
  if (text.includes(t)) console.log(' -', t);
}
const libraryTokens = ['library','book','issue','return','fine','reading room'];
console.log('\nLibrary token matches:');
for (const t of libraryTokens) {
  if (text.includes(t)) console.log(' -', t);
}

// Show where 'ac' appears
const idx = text.indexOf('ac');
if (idx !== -1) {
  console.log('\nFound "ac" at index', idx, 'context:', text.slice(Math.max(0, idx-10), idx+10));
}
console.log('substring at idx:', text.substr(idx,2));

// Simulate heuristicCategorize order (first matching branch wins)
const textLower = text;
let dept = 'Others';
if (textLower.match(/wifi|wi-?fi|internet|network|server|computer|printer/)) dept = 'IT Support';
else if (textLower.match(/water|plumb|toilet|washroom|tap|leak|light|fan|ac|electric|lift|maintenance|repair/)) dept = 'Maintenance';
else if (textLower.match(/hostel|dorm|room|accommodation|warden|laundry|bed|cleaning/)) dept = 'Hostel';
else if (textLower.match(/exam|class|lecture|faculty|course|marks|syllabus|attendance/)) dept = 'Academics';
else if (textLower.match(/mess|food|canteen|breakfast|lunch|dinner|hygiene/)) dept = 'Others';
else if (textLower.match(/security|guard|theft|safety|unauthorized|intrusion/)) dept = 'Security';
else if (textLower.match(/bus|transport|shuttle|van|vehicle|driver/)) dept = 'Transport';
else if (textLower.match(/library|book|issue|return|fine|reading room/)) dept = 'Library';
else if (textLower.match(/sports|ground|gym|coach|equipment|tournament/)) dept = 'Sports';
else if (textLower.match(/admin|office|fee|scholarship|id card|document|certificate/)) dept = 'Administration';
else if (textLower.match(/hospital|clinic|doctor|nurse|health|medical|first aid/)) dept = 'Health Center';

console.log('\nsimulated heuristic result department:', dept);

// Check priority regexes (use the same patterns as the module)
console.log('\nPriority high regex test =>', /urgent|immediately|asap|critical|not working|\bdown\b|danger|accident|fire/.test(textLower));
console.log('Priority low regex test =>', /\b(minor|sometimes|occasional|low)\b/.test(textLower));
const lowMatch = textLower.match(/\b(minor|sometimes|occasional|low)\b/);
console.log('lowMatch:', lowMatch);
console.log("text.includes('low') =>", textLower.includes('low'));
const lowIdx = textLower.indexOf('low');
if (lowIdx !== -1) console.log('low at idx', lowIdx, 'context', textLower.slice(Math.max(0, lowIdx-6), lowIdx+6));
