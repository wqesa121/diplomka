import { MongoClient } from "mongodb";

import {
  AUDIT_LOG_TTL_DAYS,
  AUDIT_LOG_TTL_SECONDS,
  AUDIT_PRESET_TTL_DAYS,
  AUDIT_PRESET_TTL_SECONDS,
} from "../src/lib/security/retention";

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.MONGO_DB_NAME || "neuracms";

function getMongoUri(): string {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is required.");
  }

  return MONGO_URI;
}

async function ensureTtlIndex(options: {
  client: MongoClient;
  dbName: string;
  collectionName: string;
  keyPattern: { createdAt: 1 };
  indexName: string;
  expireAfterSeconds: number;
}) {
  const collection = options.client.db(options.dbName).collection(options.collectionName);
  const indexes = await collection.listIndexes().toArray();

  const createdAtIndex = indexes.find((index) => {
    const keys = index.key as Record<string, unknown>;
    return keys.createdAt === 1;
  });

  if (createdAtIndex) {
    const current = createdAtIndex.expireAfterSeconds;
    if (current === options.expireAfterSeconds) {
      console.log(
        `TTL index already up to date for ${options.collectionName}: ${String(current)}s`,
      );
      return;
    }

    console.log(
      `Updating TTL index for ${options.collectionName}: ${String(current)}s -> ${String(options.expireAfterSeconds)}s`,
    );

    await options.client.db(options.dbName).command({
      collMod: options.collectionName,
      index: {
        keyPattern: options.keyPattern,
        expireAfterSeconds: options.expireAfterSeconds,
      },
    });

    return;
  }

  console.log(`Creating TTL index for ${options.collectionName}`);
  await collection.createIndex(options.keyPattern, {
    name: options.indexName,
    expireAfterSeconds: options.expireAfterSeconds,
  });
}

async function main() {
  const client = new MongoClient(getMongoUri());

  try {
    await client.connect();

    await ensureTtlIndex({
      client,
      dbName: DB_NAME,
      collectionName: "auditlogs",
      keyPattern: { createdAt: 1 },
      indexName: "auditlog_ttl_createdAt",
      expireAfterSeconds: AUDIT_LOG_TTL_SECONDS,
    });

    await ensureTtlIndex({
      client,
      dbName: DB_NAME,
      collectionName: "auditpresets",
      keyPattern: { createdAt: 1 },
      indexName: "auditpreset_ttl_createdAt",
      expireAfterSeconds: AUDIT_PRESET_TTL_SECONDS,
    });

    console.log(
      `TTL migration complete. auditlogs=${AUDIT_LOG_TTL_DAYS}d, auditpresets=${AUDIT_PRESET_TTL_DAYS}d`,
    );
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("TTL migration failed", error);
  process.exit(1);
});
