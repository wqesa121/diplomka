import mongoose from "mongoose";

import { env } from "@/lib/env";

declare global {
  var mongooseConnection: Promise<typeof mongoose> | undefined;
}

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (global.mongooseConnection) {
    return global.mongooseConnection;
  }

  global.mongooseConnection = mongoose.connect(env.MONGO_URI, {
    dbName: "neuracms",
  });

  return global.mongooseConnection;
}
