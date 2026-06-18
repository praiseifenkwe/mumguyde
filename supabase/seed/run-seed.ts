import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';
import { join } from 'path';

config({ path: join(__dirname, '.env.local') });

const vaccineData = require('./vaccine_schedule.json');
const antenatalData = require('./antenatal_schedule.json');
const dangerData = require('./danger_signs.json');
const pregnancyEnData = require('./pregnancy_content_en.json');
const pregnancyYoData = require('./pregnancy_content_yo.json');
const pregnancyIgData = require('./pregnancy_content_ig.json');
const pregnancyHaData = require('./pregnancy_content_ha.json');
const babyMilestonesData = require('./baby_milestones.json');
const healthContentData = require('./health_content.json');
const postnatalScheduleData = require('./postnatal_schedule.json');
const healthContentExtendedData = require('./health_content_extended.json');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function seed() {
  console.log('🌱 Starting MumGuide seed...\n');

  console.log('📅 Seeding antenatal_schedule...');
  const { error: antenatalErr } = await supabase.from('antenatal_schedule').upsert(antenatalData, { onConflict: 'contact_number,language' });
  if (antenatalErr) console.error('❌ antenatal_schedule:', antenatalErr.message);
  else console.log(`   ✅ ${antenatalData.length} antenatal contacts seeded`);

  console.log('💉 Seeding vaccine_schedule (with side effects)...');
  const { error: vaccineErr } = await supabase.from('vaccine_schedule').upsert(vaccineData, { onConflict: 'age_label,language' });
  if (vaccineErr) console.error('❌ vaccine_schedule:', vaccineErr.message);
  else console.log(`   ✅ ${vaccineData.length} vaccine schedule entries seeded`);

  console.log('🚨 Seeding danger_signs...');
  const { error: dangerErr } = await supabase.from('danger_signs').upsert(dangerData, { onConflict: 'category,language,sign' });
  if (dangerErr) console.error('❌ danger_signs:', dangerErr.message);
  else console.log(`   ✅ ${dangerData.length} danger signs seeded`);

  console.log('🤰 Seeding pregnancy_content (English)...');
  const { error: pregnancyEnErr } = await supabase.from('pregnancy_content').upsert(pregnancyEnData, { onConflict: 'week,language' });
  if (pregnancyEnErr) console.error('❌ pregnancy_content (en):', pregnancyEnErr.message);
  else console.log(`   ✅ ${pregnancyEnData.length} weeks seeded (en)`);

  console.log('🤰 Seeding pregnancy_content (Yoruba)...');
  const { error: pregnancyYoErr } = await supabase.from('pregnancy_content').upsert(pregnancyYoData, { onConflict: 'week,language' });
  if (pregnancyYoErr) console.error('❌ pregnancy_content (yo):', pregnancyYoErr.message);
  else console.log(`   ✅ ${pregnancyYoData.length} weeks seeded (yo)`);

  console.log('🤰 Seeding pregnancy_content (Igbo)...');
  const { error: pregnancyIgErr } = await supabase.from('pregnancy_content').upsert(pregnancyIgData, { onConflict: 'week,language' });
  if (pregnancyIgErr) console.error('❌ pregnancy_content (ig):', pregnancyIgErr.message);
  else console.log(`   ✅ ${pregnancyIgData.length} weeks seeded (ig)`);

  console.log('🤰 Seeding pregnancy_content (Hausa)...');
  const { error: pregnancyHaErr } = await supabase.from('pregnancy_content').upsert(pregnancyHaData, { onConflict: 'week,language' });
  if (pregnancyHaErr) console.error('❌ pregnancy_content (ha):', pregnancyHaErr.message);
  else console.log(`   ✅ ${pregnancyHaData.length} weeks seeded (ha)`);

  console.log('👶 Seeding baby_milestones...');
  const { error: milestonesErr } = await supabase.from('baby_milestones').upsert(babyMilestonesData, { onConflict: 'age_in_months,language' });
  if (milestonesErr) console.error('❌ baby_milestones:', milestonesErr.message);
  else console.log(`   ✅ ${babyMilestonesData.length} milestone entries seeded`);

  console.log('📋 Seeding health_content...');
  const { error: healthErr } = await supabase.from('health_content').upsert(healthContentData, { onConflict: 'category,subcategory,language' });
  if (healthErr) console.error('❌ health_content:', healthErr.message);
  else console.log(`   ✅ ${healthContentData.length} health content entries seeded`);

  console.log('🏥 Seeding postnatal_schedule...');
  const { error: postnatalErr } = await supabase.from('postnatal_schedule').upsert(postnatalScheduleData, { onConflict: 'visit_number,language' });
  if (postnatalErr) console.error('❌ postnatal_schedule:', postnatalErr.message);
  else console.log(`   ✅ ${postnatalScheduleData.length} postnatal visit entries seeded`);

  console.log('📋 Seeding health_content (extended: malaria, nutrition, birth prep)...');
  const { error: healthExtErr } = await supabase.from('health_content').upsert(healthContentExtendedData, { onConflict: 'category,subcategory,language' });
  if (healthExtErr) console.error('❌ health_content (extended):', healthExtErr.message);
  else console.log(`   ✅ ${healthContentExtendedData.length} extended health content entries seeded`);

  console.log('\n✨ Seed complete!');
  console.log('\nSummary:');
  console.log(`  - Pregnancy content: ${pregnancyEnData.length + pregnancyYoData.length + pregnancyIgData.length + pregnancyHaData.length} rows (40 weeks × 4 languages)`);
  console.log(`  - Vaccine schedule: ${vaccineData.length} rows (7 age points × 4 languages, with side effects)`);
  console.log(`  - Baby milestones: ${babyMilestonesData.length} rows (9 ages × 4 languages)`);
  console.log(`  - Health content: ${healthContentData.length} rows (7 categories × multiple topics × 4 languages)`);
  console.log(`  - Postnatal schedule: ${postnatalScheduleData.length} rows (3 visits × 4 languages)`);
}

seed().catch(console.error);
