import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const source = readFileSync('../server/src/data/profile.ts', 'utf8');
const data = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const {name, headline, summary, targetRoles, location, photoUrl, resumeUrl, publish, contact} = data.profile;
const profile = {name, headline, summary, targetRoles, location, photoUrl: photoUrl || null, resumeUrl: resumeUrl || null,
  email: publish.email ? contact.email : null, linkedin: publish.linkedin ? contact.linkedin : null, phone: publish.phone ? contact.phone : null};
const withIds = (items, prefix) => items.map((item, i) => ({...item, _id: prefix + '-' + (i + 1)}));
const snapshot = { profile, skills: withIds(data.skills, 'skill'), experience: withIds(data.experience, 'experience'),
  projects: withIds(data.projects, 'project'), education: withIds(data.education.map(({showScore, score, ...e}) => ({...e, score: showScore ? score : null})), 'education') };
mkdirSync('src/data', {recursive:true});
writeFileSync('src/data/publicPortfolio.ts', '// Public portfolio snapshot. Regenerate with npm run export:public.\nexport const publicPortfolio = ' + JSON.stringify(snapshot, null, 2) + ' as const;\n');
