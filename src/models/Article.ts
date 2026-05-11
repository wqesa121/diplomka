import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const articleSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 180,
      index: true,
    },
    metaTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    metaDescription: {
      type: String,
      required: true,
      trim: true,
      minlength: 100,
      maxlength: 180,
    },
    excerpt: {
      type: String,
      default: "",
      trim: true,
      maxlength: 320,
    },
    content: {
      type: Schema.Types.Mixed,
      required: true,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    featuredImage: {
      type: String,
      default: "",
    },
    additionalImages: {
      type: [String],
      default: [],
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
      index: true,
    },
    seoScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

export type ArticleDocument = InferSchemaType<typeof articleSchema> & {
  _id: Schema.Types.ObjectId;
};

const Article =
  (models.Article as Model<ArticleDocument>) || model("Article", articleSchema);

export default Article;
