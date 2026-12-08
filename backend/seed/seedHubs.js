const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const connectDB = require('../config/db');
const Hub = require('../models/Hub');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const DEFAULT_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    code: 'AMD-01',
    city: 'Ahmedabad',
    state: 'Gujarat',
    address: 'Plot 14, Sarkhej-Gandhinagar Highway, Ahmedabad 380015',
    isActive: true,
  },
  {
    name: 'Mumbai West Hub',
    code: 'BOM-01',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Unit 8, Andheri East Logistics Park, Mumbai 400069',
    isActive: true,
  },
  {
    name: 'Delhi North Hub',
    code: 'DEL-01',
    city: 'New Delhi',
    state: 'Delhi',
    address: 'Sector 18, Okhla Industrial Area Phase II, New Delhi 110020',
    isActive: true,
  },
];

/**
 * Seeds default hubs idempotently without deleting or overwriting existing records.
 */
async function seedHubs(hubModel = Hub) {
  let insertedCount = 0;
  let existingCount = 0;

  for (const hub of DEFAULT_HUBS) {
    const result = await hubModel.updateOne(
      { code: hub.code },
      { $setOnInsert: hub },
      { upsert: true, runValidators: true }
    );

    if (result.upsertedCount > 0) {
      insertedCount += 1;
    } else {
      existingCount += 1;
    }
  }

  return {
    totalSeededList: DEFAULT_HUBS.length,
    insertedCount,
    existingCount,
  };
}

async function run() {
  try {
    await connectDB();
    const summary = await seedHubs();
    console.log(
      `Hub seeding completed: ${summary.insertedCount} inserted, ${summary.existingCount} already existed.`
    );
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error(`Hub seeding failed: ${error.message}`);
    await mongoose.connection.close().catch(() => {});
    process.exit(1);
  }
}

if (require.main === module) {
  run();
}

module.exports = { DEFAULT_HUBS, seedHubs };
