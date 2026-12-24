import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { categoryFor } from '../src/data/projectCategories.ts';
import { guideFor } from '../src/data/projectGuides.ts';
import { portfolioKind, projectSources } from '../src/lib/projectPost.ts';

const projects = [
  'anchor','anycontext','anyshot','barter-trader','broadcast','chess-cli','dotfiles',
  'fiber','flappy-bird','fsrc','gymnasia','humagen','humagen-cli','humagen-sdk','incipit',
  'inkmap','jamalong','languide','lazyspeak.nvim','lightning-kfold','linear-gp','mnemonist',
  'oag','open-artifact-protocol','openlearn','orchagent','playscape','sr','streamsafe',
  'urmzd.com','vitrum','vultus','whiteboardy','zigbee-skill','zoro',
];
const research = ['rlgp-thesis','md-classifier','lepus-classifier'];
const source = id => ({githubUrl: `https://github.com/urmzd/${id}`});
test('every curated entry has its own introduction and primary sources',()=>{
  const leads=new Set();
  for(const id of [...projects,...research]){
    const guide=guideFor(id);
    assert.ok(guide?.name && guide.lead && guide.paragraphs.length, id);
    assert.ok(!leads.has(guide.lead), id);
    leads.add(guide.lead);
    const {githubUrl}=source(id);
    const links=projectSources(id,{githubUrl},guide.links);
    assert.ok(links.has(githubUrl));
    assert.equal(links.get(`${githubUrl}#readme`),'README');
    if (research.includes(id)) assert.ok([...links.values()].some(label=>label.includes('PDF')));
    for(const href of links.keys())assert.match(href,/^(https:\/\/|\/(projects|research)(?:\/|$))/);
  }
});
test('new or unknown entries keep links only, with no duplicate homepage or inherited guide',()=>{
  for(const id of ['example','constructor','__proto__']){
    assert.equal(guideFor(id),undefined);
    const data=source(id);
    assert.deepEqual([...projectSources(id,{...data,homepageUrl:`https://urmzd.com/projects/${id}/`}).values()],['GitHub','README']);
    assert.equal(projectSources(id,{...data,homepageUrl:'https://example.org/'}).size,3);
  }
});
test('the framework is software and the thesis is research with reciprocal canonical links',()=>{
  assert.equal(portfolioKind('linear-gp','research'),'project');
  assert.equal(categoryFor('linear-gp',['research']),'ml');
  for(const id of research) assert.equal(portfolioKind(id,'research'),'research');
  const hrefs=id=>guideFor(id).links.map(([,href])=>href);
  assert.ok(hrefs('linear-gp').includes('/research/rlgp-thesis'));
  assert.ok(hrefs('rlgp-thesis').includes('/projects/linear-gp'));
  assert.ok(!hrefs('rlgp-thesis').includes('/research/linear-gp'));
});

test('each curated project has a local cover or its pair of site prints', () => {
  for (const id of projects) {
    const files = id === 'urmzd.com'
      ? ['public/images/splash/wave-paper.webp', 'public/images/splash/wave-charcoal.webp']
      : ['src/assets/project-art/' + id + '.webp'];
    for (const file of files) {
      const data = readFileSync(new URL('../' + file, import.meta.url));
      assert.equal(data.toString('ascii', 0, 4), 'RIFF', file);
      assert.equal(data.toString('ascii', 8, 12), 'WEBP', file);
      assert.equal(data.readUInt32LE(4) + 8, data.length, file);
    }
  }
});
