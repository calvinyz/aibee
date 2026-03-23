import {
  pgTable,
  text,
  timestamp,
  boolean,
  uuid,
  index,
  jsonb,
  integer,
} from "drizzle-orm/pg-core";

export const appUser = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name"),
    image: text("image"),
    provider: text("provider"), // 'google', 'facebook', 'apple', 'email'
    providerId: text("provider_id"), // ID from OAuth provider
    password: text("password"), // For email/password auth (will be hashed)
    emailVerified: boolean("email_verified").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    lastLoginAt: timestamp("last_login_at"),
  },
  (table) => [
    index("users_email_idx").on(table.email),
    index("users_provider_idx").on(table.provider, table.providerId),
  ]
);

export type User = typeof appUser.$inferSelect;
export type NewUser = typeof appUser.$inferInsert;

export const block = pgTable(
  "blocks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    description: text("description"),
    blkType: text("blk_type").notNull().unique(),
    itemType: text("item_type"),
    pyImport: text("py_import"),
    params: text("params").array(),
    optionalParams: jsonb("optional_params"),
    blkCategories: text("blk_categories").array(),
    tags: text("tags").array(),
    module: text("module"),
    version: text("version"),
    premiumLevel: integer("premium_level").default(0),
    output: text("output"),
    inputs: jsonb("inputs"),
    fields: jsonb("fields"),
    blkMessage: text("blk_message"),
    blkCode: text("blk_code"),
    contents: jsonb("contents"),
    outputVars: text("output_vars").array(),
    displayOrder: integer("display_order").default(0),
    importAlias: jsonb("import_alias"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("blocks_name_idx").on(table.name),
    index("blocks_blk_type_idx").on(table.blkType),
    index("blocks_blk_categories_idx").on(table.blkCategories),
    index("blocks_module_idx").on(table.module),
    index("blocks_premium_level_idx").on(table.premiumLevel),
  ]
);

export type Block = typeof block.$inferSelect;
export type NewBlock = typeof block.$inferInsert;

export const project = pgTable(
  "projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    jsonData: jsonb("json_data").default({}),
    origJsonData: jsonb("orig_json_data").default({}),
    description: text("description"),
    isPublic: boolean("is_public").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => appUser.id),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    updatedBy: uuid("updated_by").references(() => appUser.id),
    usedBy: uuid("used_by").references(() => appUser.id),
    usedAt: timestamp("used_at"),
  },
  (table) => [
    index("projects_created_by_idx").on(table.createdBy),
    index("projects_is_public_idx").on(table.isPublic),
    index("projects_used_by_idx").on(table.usedBy),
  ]
);

export type Project = typeof project.$inferSelect;
export type NewProject = typeof project.$inferInsert;

export const category = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  displayName: text("display_name"),
  description: text("description"),
  colour: text("colour"),
  custom: text("custom"),
  isVisible: boolean("is_visible").default(true),
  displayOrder: integer("display_order"),
  kind: text("kind"),
});

export type Category = typeof category.$inferSelect;
export type NewCategory = typeof category.$inferInsert;

export const tutorial = pgTable(
  "tutorials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    tags: text("tags").array(),
    isPublic: boolean("is_public").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => appUser.id),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    updatedBy: uuid("updated_by").references(() => appUser.id),
    usedBy: uuid("used_by").references(() => appUser.id),
    usedAt: timestamp("used_at"),
  },
  (table) => [
    index("tutorials_created_by_idx").on(table.createdBy),
    index("tutorials_is_public_idx").on(table.isPublic),
    index("tutorials_tags_idx").on(table.tags),
    index("tutorials_used_by_idx").on(table.usedBy),
  ]
);

export type Tutorial = typeof tutorial.$inferSelect;
export type NewTutorial = typeof tutorial.$inferInsert;

// User Materials
export const userMaterials = pgTable(
  "materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    type: text("type").notNull(), // 'video' | 'image' | 'web_link' | 'document'
    url: text("url"),
    content: text("content"),
    metadata: jsonb("metadata").default({}),
    isPublic: boolean("is_public").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => appUser.id).notNull(),
    updatedBy: uuid("updated_by").references(() => appUser.id).notNull(),
    usedBy: uuid("used_by").references(() => appUser.id),
    usedAt: timestamp("used_at"),
  },
  (table) => [
    index("materials_created_by_idx").on(table.createdBy),
    index("materials_type_idx").on(table.type),
    index("materials_is_public_idx").on(table.isPublic),
    index("materials_used_by_idx").on(table.usedBy),
  ]
);

export type UserMaterial = typeof userMaterials.$inferSelect;
export type NewUserMaterial = typeof userMaterials.$inferInsert;

// Tutorial Materials Junction Table
export const tutorialMaterials = pgTable(
  "tutorial_materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tutorialId: uuid("tutorial_id").references(() => tutorial.id, { onDelete: "cascade" }).notNull(),
    materialId: uuid("material_id").references(() => userMaterials.id, { onDelete: "cascade" }).notNull(),
    displayOrder: integer("display_order").default(0),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [
    index("tutorial_materials_tutorial_id_idx").on(table.tutorialId),
    index("tutorial_materials_material_id_idx").on(table.materialId),
    index("tutorial_materials_display_order_idx").on(table.tutorialId, table.displayOrder),
  ]
);

export type TutorialMaterial = typeof tutorialMaterials.$inferSelect;
export type NewTutorialMaterial = typeof tutorialMaterials.$inferInsert;

// User Assignments
export const userAssignments = pgTable(
  "assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    instructions: text("instructions").notNull(),
    responseType: text("response_type").notNull(), // 'project' | 'text'
    dueDate: timestamp("due_date"),
    metadata: jsonb("metadata").default({}),
    isPublic: boolean("is_public").default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => appUser.id).notNull(),
    updatedBy: uuid("updated_by").references(() => appUser.id).notNull(),
    usedBy: uuid("used_by").references(() => appUser.id),
    usedAt: timestamp("used_at"),
  },
  (table) => [
    index("assignments_created_by_idx").on(table.createdBy),
    index("assignments_response_type_idx").on(table.responseType),
    index("assignments_is_public_idx").on(table.isPublic),
    index("assignments_used_by_idx").on(table.usedBy),
  ]
);

export type UserAssignment = typeof userAssignments.$inferSelect;
export type NewUserAssignment = typeof userAssignments.$inferInsert;

// Tutorial Assignments Junction Table
export const tutorialAssignments = pgTable(
  "tutorial_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tutorialId: uuid("tutorial_id").references(() => tutorial.id, { onDelete: "cascade" }).notNull(),
    assignmentId: uuid("assignment_id").references(() => userAssignments.id, { onDelete: "cascade" }).notNull(),
    displayOrder: integer("display_order").default(0),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [
    index("tutorial_assignments_tutorial_id_idx").on(table.tutorialId),
    index("tutorial_assignments_assignment_id_idx").on(table.assignmentId),
    index("tutorial_assignments_display_order_idx").on(table.tutorialId, table.displayOrder),
  ]
);

export type TutorialAssignment = typeof tutorialAssignments.$inferSelect;
export type NewTutorialAssignment = typeof tutorialAssignments.$inferInsert;

// Tutorial Projects Junction Table
export const tutorialProjects = pgTable(
  "tutorial_projects",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tutorialId: uuid("tutorial_id").references(() => tutorial.id, { onDelete: "cascade" }).notNull(),
    projectId: uuid("project_id").references(() => project.id, { onDelete: "cascade" }).notNull(),
    displayOrder: integer("display_order").default(0),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [
    index("tutorial_projects_tutorial_id_idx").on(table.tutorialId),
    index("tutorial_projects_project_id_idx").on(table.projectId),
    index("tutorial_projects_display_order_idx").on(table.tutorialId, table.displayOrder),
  ]
);

export type TutorialProject = typeof tutorialProjects.$inferSelect;
export type NewTutorialProject = typeof tutorialProjects.$inferInsert;

export const appClass = pgTable(
  "classes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    description: text("description"),
    classCode: text("class_code").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
    createdBy: uuid("created_by").references(() => appUser.id).notNull(),
  },
  (table) => [
    index("classes_created_by_idx").on(table.createdBy),
    index("classes_class_code_idx").on(table.classCode),
  ]
);

export type AppClass = typeof appClass.$inferSelect;
export type NewAppClass = typeof appClass.$inferInsert;

// Class Members
export const classMembers = pgTable(
  "class_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id").references(() => appClass.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => appUser.id, { onDelete: "cascade" }).notNull(),
    role: text("role").notNull(), // 'teacher' | 'student'
    joinedAt: timestamp("joined_at").defaultNow().notNull(),
  },
  (table) => [
    index("class_members_class_id_idx").on(table.classId),
    index("class_members_user_id_idx").on(table.userId),
    index("class_members_role_idx").on(table.role),
  ]
);

export type ClassMember = typeof classMembers.$inferSelect;
export type NewClassMember = typeof classMembers.$inferInsert;

// Class Tutorials Junction Table
export const classTutorials = pgTable(
  "class_tutorials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id").references(() => appClass.id, { onDelete: "cascade" }).notNull(),
    tutorialId: uuid("tutorial_id").references(() => tutorial.id, { onDelete: "cascade" }).notNull(),
    displayOrder: integer("display_order").default(0),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [
    index("class_tutorials_class_id_idx").on(table.classId),
    index("class_tutorials_tutorial_id_idx").on(table.tutorialId),
    index("class_tutorials_display_order_idx").on(table.classId, table.displayOrder),
  ]
);

export type ClassTutorial = typeof classTutorials.$inferSelect;
export type NewClassTutorial = typeof classTutorials.$inferInsert;

// Class Posts
export const classPosts = pgTable(
  "class_posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    classId: uuid("class_id").references(() => appClass.id, { onDelete: "cascade" }).notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    createdBy: uuid("created_by").references(() => appUser.id).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("class_posts_class_id_idx").on(table.classId),
    index("class_posts_created_by_idx").on(table.createdBy),
  ]
);

export type ClassPost = typeof classPosts.$inferSelect;
export type NewClassPost = typeof classPosts.$inferInsert;

// Submissions
export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assignmentId: uuid("assignment_id").references(() => userAssignments.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => appUser.id, { onDelete: "cascade" }).notNull(),
    answer: text("answer"),
    content: text("content"),
    isSubmitted: boolean("is_submitted").default(false),
    submittedAt: timestamp("submitted_at"),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("submissions_assignment_id_idx").on(table.assignmentId),
    index("submissions_user_id_idx").on(table.userId),
    index("submissions_is_submitted_idx").on(table.isSubmitted),
  ]
);

export type Submission = typeof submissions.$inferSelect;
export type NewSubmission = typeof submissions.$inferInsert;

// Grades
export const grades = pgTable(
  "grades",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    submissionId: uuid("submission_id").references(() => submissions.id, { onDelete: "cascade" }).notNull(),
    userId: uuid("user_id").references(() => appUser.id, { onDelete: "cascade" }).notNull(),
    assignmentId: uuid("assignment_id").references(() => userAssignments.id, { onDelete: "cascade" }).notNull(),
    grade: text("grade"),
    comment: text("comment"),
    gradedBy: uuid("graded_by").references(() => appUser.id),
    gradedAt: timestamp("graded_at"),
  },
  (table) => [
    index("grades_submission_id_idx").on(table.submissionId),
    index("grades_user_id_idx").on(table.userId),
    index("grades_assignment_id_idx").on(table.assignmentId),
  ]
);

export type Grade = typeof grades.$inferSelect;
export type NewGrade = typeof grades.$inferInsert;
