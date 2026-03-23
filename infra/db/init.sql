-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Set timezone
SET timezone = 'UTC';

-- Create users table (matching the schema from the app)
CREATE TABLE IF NOT EXISTS users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT,
    image TEXT,
    provider TEXT,
    provider_id TEXT,
    password TEXT,
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    last_login_at TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);
CREATE INDEX IF NOT EXISTS users_provider_idx ON users(provider, provider_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create blocks table
CREATE TABLE IF NOT EXISTS blocks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    blk_type TEXT NOT NULL UNIQUE,
    item_type TEXT,
    py_import TEXT,
    params TEXT[],
    optional_params JSONB,
    blk_categories TEXT[],
    tags TEXT[],
    module TEXT,
    version TEXT,
    premium_level INTEGER DEFAULT 0,
    output TEXT,
    inputs JSONB,
    fields JSONB,
    blk_message TEXT,
    blk_code TEXT,
    contents JSONB,
    output_vars TEXT[],
    display_order INTEGER DEFAULT 0,
    import_alias JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for blocks table
CREATE INDEX IF NOT EXISTS blocks_name_idx ON blocks(name);
CREATE INDEX IF NOT EXISTS blocks_blk_type_idx ON blocks(blk_type);
CREATE INDEX IF NOT EXISTS blocks_blk_categories_idx ON blocks USING GIN(blk_categories);
CREATE INDEX IF NOT EXISTS blocks_module_idx ON blocks(module);
CREATE INDEX IF NOT EXISTS blocks_premium_level_idx ON blocks(premium_level);
CREATE INDEX IF NOT EXISTS blocks_item_type_idx ON blocks(item_type);
CREATE INDEX IF NOT EXISTS blocks_tags_idx ON blocks USING GIN(tags);

-- GIN indexes for JSONB columns to improve query performance
CREATE INDEX IF NOT EXISTS blocks_optional_params_gin_idx ON blocks USING GIN(optional_params);
CREATE INDEX IF NOT EXISTS blocks_contents_gin_idx ON blocks USING GIN(contents);
CREATE INDEX IF NOT EXISTS blocks_import_alias_gin_idx ON blocks USING GIN(import_alias);
CREATE INDEX IF NOT EXISTS blocks_inputs_gin_idx ON blocks USING GIN(inputs);
CREATE INDEX IF NOT EXISTS blocks_fields_gin_idx ON blocks USING GIN(fields);


-- Create trigger to automatically update updated_at for block table
CREATE TRIGGER update_blocks_updated_at BEFORE UPDATE ON blocks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    json_data JSONB DEFAULT '{}'::jsonb,
    orig_json_data JSONB DEFAULT '{}'::jsonb,
    description TEXT,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_by UUID REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_by UUID REFERENCES users(id),
    used_by UUID REFERENCES users(id),
    used_at TIMESTAMP
);

-- Create indexes for projects table
CREATE INDEX IF NOT EXISTS projects_created_by_idx ON projects(created_by);
CREATE INDEX IF NOT EXISTS projects_is_public_idx ON projects(is_public);
CREATE INDEX IF NOT EXISTS projects_used_by_idx ON projects(used_by);

-- GIN indexes for JSONB columns to improve update/query performance
CREATE INDEX IF NOT EXISTS projects_json_data_gin_idx ON projects USING GIN (json_data);
CREATE INDEX IF NOT EXISTS projects_orig_json_data_gin_idx ON projects USING GIN (orig_json_data);

-- Create trigger to automatically update updated_at for projects table
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    display_name TEXT,
    description TEXT,
    colour TEXT,
    custom TEXT,
    is_visible BOOLEAN DEFAULT TRUE,
    display_order INTEGER,
    kind TEXT
);

-- Create indexes for categories table
CREATE INDEX IF NOT EXISTS categories_name_idx ON categories(name);
CREATE INDEX IF NOT EXISTS categories_display_order_idx ON categories(display_order);
CREATE INDEX IF NOT EXISTS categories_is_visible_idx ON categories(is_visible);

-- Create tutorials table
CREATE TABLE IF NOT EXISTS tutorials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    tags TEXT[],
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_by UUID REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_by UUID REFERENCES users(id),
    used_by UUID REFERENCES users(id),
    used_at TIMESTAMP
);

-- Create indexes for tutorial table
CREATE INDEX IF NOT EXISTS tutorials_created_by_idx ON tutorials(created_by);
CREATE INDEX IF NOT EXISTS tutorials_is_public_idx ON tutorials(is_public);
CREATE INDEX IF NOT EXISTS tutorials_tags_idx ON tutorials USING GIN(tags);
CREATE INDEX IF NOT EXISTS tutorials_used_by_idx ON tutorials(used_by);

-- Create trigger to automatically update updated_at for tutorial table
CREATE TRIGGER update_tutorials_updated_at BEFORE UPDATE ON tutorials
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create materials table (user materials for tutorials)
CREATE TABLE IF NOT EXISTS materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    type TEXT NOT NULL,
    url TEXT,
    content TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_by UUID REFERENCES users(id) NOT NULL,
    updated_by UUID REFERENCES users(id) NOT NULL,
    used_by UUID REFERENCES users(id),
    used_at TIMESTAMP
);

-- Create indexes for materials table
CREATE INDEX IF NOT EXISTS materials_created_by_idx ON materials(created_by);
CREATE INDEX IF NOT EXISTS materials_type_idx ON materials(type);
CREATE INDEX IF NOT EXISTS materials_is_public_idx ON materials(is_public);
CREATE INDEX IF NOT EXISTS materials_used_by_idx ON materials(used_by);

-- GIN index for JSONB column to improve query performance
CREATE INDEX IF NOT EXISTS materials_metadata_gin_idx ON materials USING GIN(metadata);

-- Create trigger to automatically update updated_at for materials table
CREATE TRIGGER update_materials_updated_at BEFORE UPDATE ON materials
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create tutorial_materials junction table
CREATE TABLE IF NOT EXISTS tutorial_materials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tutorial_id UUID REFERENCES tutorials(id) ON DELETE CASCADE NOT NULL,
    material_id UUID REFERENCES materials(id) ON DELETE CASCADE NOT NULL,
    display_order INTEGER DEFAULT 0,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for tutorial_materials table
CREATE INDEX IF NOT EXISTS tutorial_materials_tutorial_id_idx ON tutorial_materials(tutorial_id);
CREATE INDEX IF NOT EXISTS tutorial_materials_material_id_idx ON tutorial_materials(material_id);
CREATE INDEX IF NOT EXISTS tutorial_materials_display_order_idx ON tutorial_materials(tutorial_id, display_order);

-- Create assignments table (user assignments for tutorials)
CREATE TABLE IF NOT EXISTS assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    instructions TEXT NOT NULL,
    response_type TEXT NOT NULL,
    due_date TIMESTAMP,
    metadata JSONB DEFAULT '{}'::jsonb,
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_by UUID REFERENCES users(id) NOT NULL,
    updated_by UUID REFERENCES users(id) NOT NULL,
    used_by UUID REFERENCES users(id),
    used_at TIMESTAMP
);

-- Create indexes for assignments table
CREATE INDEX IF NOT EXISTS assignments_created_by_idx ON assignments(created_by);
CREATE INDEX IF NOT EXISTS assignments_response_type_idx ON assignments(response_type);
CREATE INDEX IF NOT EXISTS assignments_is_public_idx ON assignments(is_public);
CREATE INDEX IF NOT EXISTS assignments_used_by_idx ON assignments(used_by);

-- GIN index for JSONB column to improve query performance
CREATE INDEX IF NOT EXISTS assignments_metadata_gin_idx ON assignments USING GIN(metadata);

-- Create trigger to automatically update updated_at for assignments table
CREATE TRIGGER update_assignments_updated_at BEFORE UPDATE ON assignments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create tutorial_assignments junction table
CREATE TABLE IF NOT EXISTS tutorial_assignments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tutorial_id UUID REFERENCES tutorials(id) ON DELETE CASCADE NOT NULL,
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE NOT NULL,
    display_order INTEGER DEFAULT 0,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for tutorial_assignments table
CREATE INDEX IF NOT EXISTS tutorial_assignments_tutorial_id_idx ON tutorial_assignments(tutorial_id);
CREATE INDEX IF NOT EXISTS tutorial_assignments_assignment_id_idx ON tutorial_assignments(assignment_id);
CREATE INDEX IF NOT EXISTS tutorial_assignments_display_order_idx ON tutorial_assignments(tutorial_id, display_order);

-- Create tutorial_projects junction table
CREATE TABLE IF NOT EXISTS tutorial_projects (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tutorial_id UUID REFERENCES tutorials(id) ON DELETE CASCADE NOT NULL,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    display_order INTEGER DEFAULT 0,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for tutorial_projects table
CREATE INDEX IF NOT EXISTS tutorial_projects_tutorial_id_idx ON tutorial_projects(tutorial_id);
CREATE INDEX IF NOT EXISTS tutorial_projects_project_id_idx ON tutorial_projects(project_id);
CREATE INDEX IF NOT EXISTS tutorial_projects_display_order_idx ON tutorial_projects(tutorial_id, display_order);

-- Create classes table (AIBEE classes for classroom module)
CREATE TABLE IF NOT EXISTS classes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    class_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    created_by UUID REFERENCES users(id) NOT NULL
);

-- Create indexes for classes table
CREATE INDEX IF NOT EXISTS classes_created_by_idx ON classes(created_by);
CREATE INDEX IF NOT EXISTS classes_class_code_idx ON classes(class_code);

-- Create trigger to automatically update updated_at for classes table
CREATE TRIGGER update_classes_updated_at BEFORE UPDATE ON classes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create class_members table (class membership with roles)
CREATE TABLE IF NOT EXISTS class_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    role TEXT NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for class_members table
CREATE INDEX IF NOT EXISTS class_members_class_id_idx ON class_members(class_id);
CREATE INDEX IF NOT EXISTS class_members_user_id_idx ON class_members(user_id);
CREATE INDEX IF NOT EXISTS class_members_role_idx ON class_members(role);

-- Create class_posts table (posts/announcements within a class)
CREATE TABLE IF NOT EXISTS class_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_by UUID REFERENCES users(id) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for class_posts table
CREATE INDEX IF NOT EXISTS class_posts_class_id_idx ON class_posts(class_id);
CREATE INDEX IF NOT EXISTS class_posts_created_by_idx ON class_posts(created_by);

-- Create trigger to automatically update updated_at for class_posts table
CREATE TRIGGER update_class_posts_updated_at BEFORE UPDATE ON class_posts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create class_tutorials table (junction table for class-tutorial associations)
CREATE TABLE IF NOT EXISTS class_tutorials (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    class_id UUID REFERENCES classes(id) ON DELETE CASCADE NOT NULL,
    tutorial_id UUID REFERENCES tutorials(id) ON DELETE CASCADE NOT NULL,
    display_order INTEGER DEFAULT 0,
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for class_tutorials table
CREATE INDEX IF NOT EXISTS class_tutorials_class_id_idx ON class_tutorials(class_id);
CREATE INDEX IF NOT EXISTS class_tutorials_tutorial_id_idx ON class_tutorials(tutorial_id);
CREATE INDEX IF NOT EXISTS class_tutorials_display_order_idx ON class_tutorials(class_id, display_order);

-- Create submissions table (student submissions for assignments)
CREATE TABLE IF NOT EXISTS submissions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    answer TEXT,
    content TEXT,
    is_submitted BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Create indexes for submissions table
CREATE INDEX IF NOT EXISTS submissions_assignment_id_idx ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS submissions_user_id_idx ON submissions(user_id);
CREATE INDEX IF NOT EXISTS submissions_is_submitted_idx ON submissions(is_submitted);

-- Create trigger to automatically update updated_at for submissions table
CREATE TRIGGER update_submissions_updated_at BEFORE UPDATE ON submissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create grades table (grading submissions for assignments)
CREATE TABLE IF NOT EXISTS grades (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE NOT NULL,
    grade VARCHAR(8),
    comment TEXT,
    graded_by UUID REFERENCES users(id),
    graded_at TIMESTAMP
);

-- Create indexes for grades table
CREATE INDEX IF NOT EXISTS grades_submission_id_idx ON grades(submission_id);
CREATE INDEX IF NOT EXISTS grades_user_id_idx ON grades(user_id);
CREATE INDEX IF NOT EXISTS grades_assignment_id_idx ON grades(assignment_id);

-- Insert built-in blocks
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('logic_null', NULL, 'logic_null', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('logic_boolean', NULL, 'logic_boolean', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "BOOL", "type": "field_dropdown", "options": [["True", "TRUE"], ["False", "FALSE"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('controls_for', NULL, 'controls_for', 'built-in', NULL, NULL, NULL, '{loops}', '{loops}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "FROM", "type": "input_value", "align": "RIGHT", "check": "Number"}, {"name": "TO", "type": "input_value", "align": "RIGHT", "check": "Number"}, {"name": "BY", "type": "input_value", "align": "RIGHT", "check": "Number"}, {"name": "DO", "type": "input_statement"}]'::jsonb, '[{"name": "VAR", "type": "field_variable", "variable": null}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES( 'controls_forEach', NULL, 'controls_forEach', 'built-in', NULL, NULL, NULL, '{loops}', '{loops}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_value", "check": "Array"}, {"name": "DO", "type": "input_statement"}]'::jsonb, '[{"name": "VAR", "type": "field_variable", "variable": null}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('controls_if', NULL, 'controls_if', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "IF0", "type": "input_value", "check": "Boolean"}, {"name": "DO0", "type": "input_statement"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('controls_ifelse', NULL, 'controls_ifelse', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "IF0", "type": "input_value", "check": "Boolean"}, {"name": "DO0", "type": "input_statement"}, {"name": "ELSE", "type": "input_statement"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('controls_repeat_ext', NULL, 'controls_repeat_ext', 'built-in', NULL, NULL, NULL, '{loops}', '{loops}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "TIMES", "type": "input_value", "check": "Number"}, {"name": "DO", "type": "input_statement"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('controls_whileUntil', NULL, 'controls_whileUntil', 'built-in', NULL, NULL, NULL, '{loops}', '{loops}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "BOOL", "type": "input_value", "check": "Boolean"}, {"name": "DO", "type": "input_statement"}]'::jsonb, '[{"name": "MODE", "type": "field_dropdown", "options": [["while", "WHILE"], ["until", "UNTIL"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_getIndex', NULL, 'lists_getIndex', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_indexOf', NULL, 'lists_indexOf', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_isEmpty', NULL, 'lists_isEmpty', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value", "check": ["String", "Array"]}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_length', NULL, 'lists_length', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value", "check": ["String", "Array"]}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_repeat', NULL, 'lists_repeat', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "ITEM", "type": "input_value"}, {"name": "NUM", "type": "input_value", "check": "Number"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_reverse', NULL, 'lists_reverse', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_value", "check": "Array"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_setIndex', NULL, 'lists_setIndex', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_sort', NULL, 'lists_sort', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_split', NULL, 'lists_split', 'built-in', NULL, NULL, NULL, '{lists}', '{lists}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "DELIM", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('logic_compare', NULL, 'logic_compare', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "A", "type": "input_value"}, {"name": "B", "type": "input_value"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["=", "EQ"], ["≠", "NEQ"], ["‏<", "LT"], ["‏≤", "LTE"], ["‏>", "GT"], ["‏≥", "GTE"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('logic_negate', NULL, 'logic_negate', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "BOOL", "type": "input_value", "check": "Boolean"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('logic_operation', NULL, 'logic_operation', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "A", "type": "input_value", "check": "Boolean"}, {"name": "B", "type": "input_value", "check": "Boolean"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["and", "AND"], ["or", "OR"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('logic_ternary', NULL, 'logic_ternary', 'built-in', NULL, NULL, NULL, '{logic}', '{logic}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "IF", "type": "input_value", "check": "Boolean"}, {"name": "THEN", "type": "input_value"}, {"name": "ELSE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_arithmetic', NULL, 'math_arithmetic', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "A", "type": "input_value", "check": "Number"}, {"name": "B", "type": "input_value", "check": "Number"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["+", "ADD"], ["-", "MINUS"], ["*", "MULTIPLY"], ["/", "DIVIDE"], ["**", "POWER"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_atan2', NULL, 'math_atan2', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "X", "type": "input_value", "check": "Number"}, {"name": "Y", "type": "input_value", "check": "Number"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_constant', NULL, 'math_constant', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "CONSTANT", "type": "field_dropdown", "options": [["π", "PI"], ["e", "E"], ["φ", "GOLDEN_RATIO"], ["sqrt(2)", "SQRT2"], ["sqrt(½)", "SQRT1_2"], ["∞", "INFINITY"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_constrain', NULL, 'math_constrain', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value", "check": "Number"}, {"name": "LOW", "type": "input_value", "check": "Number"}, {"name": "HIGH", "type": "input_value", "check": "Number"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_modulo', NULL, 'math_modulo', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "DIVIDEND", "type": "input_value", "check": "Number"}, {"name": "DIVISOR", "type": "input_value", "check": "Number"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_number', NULL, 'math_number', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "NUM", "type": "field_number", "value": 0}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_number_property', NULL, 'math_number_property', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "NUMBER_TO_CHECK", "type": "input_value", "check": "Number"}]'::jsonb, '[{"name": "PROPERTY", "type": "field_dropdown", "options": [["is even", "EVEN"], ["is odd}", "ODD"], ["is prime", "PRIME"], ["is whole", "WHOLE"], ["> 0", "POSITIVE"], ["< 0", "NEGATIVE"], ["is divisible by", "DIVISIBLE_BY"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_on_list', NULL, 'math_on_list', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_value", "check": "Array"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["sum", "SUM"], ["min", "MIN"], ["max", "MAX"], ["average", "AVERAGE"], ["median", "MEDIAN"], ["mode", "MODE"], ["std_dev", "STD_DEV"], ["random", "RANDOM"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_random_float', NULL, 'math_random_float', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_random_int', NULL, 'math_random_int', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "FROM", "type": "input_value", "check": "Number"}, {"name": "TO", "type": "input_value", "check": "Number"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_round', NULL, 'math_round', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "NUM", "type": "input_value", "check": "Number"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["round", "ROUND"], ["round up", "ROUNDUP"], ["round down", "ROUNDDOWN"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_single', NULL, 'math_single', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "NUM", "type": "input_value", "check": "Number"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["root", "ROOT"], ["abs", "ABS"], ["-", "NEG"], ["ln", "LN"], ["log10", "LOG10"], ["e^", "EXP"], ["10^", "POW10"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('math_trig', NULL, 'math_trig', 'built-in', NULL, NULL, NULL, '{math}', '{math}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "NUM", "type": "input_value", "check": "Number"}]'::jsonb, '[{"name": "OP", "type": "field_dropdown", "options": [["sin", "SIN"], ["cos", "COS"], ["tan", "TAN"], ["asin", "ASIN"], ["acos", "ACOS"], ["atan", "ATAN"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text', NULL, 'text', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "TEXT", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_append', NULL, 'text_append', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "TEXT", "type": "input_value"}]'::jsonb, '[{"name": "VAR", "type": "field_variable", "variable": ""}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_changeCase', NULL, 'text_changeCase', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "TEXT", "type": "input_value", "check": "String"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_charAt', NULL, 'text_charAt', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value", "check": "String"}]'::jsonb, '[{"name": "WHERE", "type": "field_dropdown", "options": [["from_start", "FROM_START"], ["from_end", "FROM_END"], ["first", "FIRST"], ["last", "LAST"], ["random", "RANDOM"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_count', NULL, 'text_count', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "SUB", "type": "input_value", "check": "String"}, {"name": "TEXT", "type": "input_value", "check": "String"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_getSubstring', NULL, 'text_getSubstring', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "STRING", "type": "input_value", "check": "String"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_indexOf', NULL, 'text_indexOf', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value", "check": "String"}, {"name": "FIND", "type": "input_value", "check": "String"}]'::jsonb, '[{"name": "END", "type": "field_dropdown", "options": [["first", "FIRST"], ["last", "LAST"]]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_isEmpty', NULL, 'text_isEmpty', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_join', NULL, 'text_join', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_length', NULL, 'text_length', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value", "check": ["String", "Array"]}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_replace', NULL, 'text_replace', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "FROM", "type": "input_value", "check": "String"}, {"name": "TO", "type": "input_value", "check": "String"}, {"name": "TEXT", "type": "input_value", "check": "String"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_reverse', NULL, 'text_reverse', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "TEXT", "type": "input_value", "check": "String"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('text_trim', NULL, 'text_trim', 'built-in', NULL, NULL, NULL, '{text}', '{text}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "TEXT", "type": "input_value", "check": "String"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('variables_get', NULL, 'variables_get', 'built-in', NULL, NULL, NULL, '{variables}', '{variables}', 'blockly', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "VAR", "type": "field_variable", "variable": "var"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('variables_set', NULL, 'variables_set', 'built-in', NULL, NULL, NULL, '{variables}', '{variables}', 'blockly', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, '[{"name": "VAR", "type": "field_variable", "variable": "var"}]'::jsonb, NULL, NULL, NULL, NULL);

-- -- Insert custom blocks
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_accessor_set', NULL, 'lists_accessor_set', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_value"}, {"name": "OPEN_BRACKET", "type": "input_dummy"}, {"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_accessor_get', NULL, 'lists_accessor_get', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, 'ANY', 0, NULL, '[{"name": "LIST", "type": "input_value"}, {"name": "OPEN_BRACKET", "type": "input_dummy"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_slicing_start_end', NULL, 'lists_slicing_start_end', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, 'LIST', 0, NULL, '[{"name": "START", "type": "input_value"}, {"name": "END", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_slicing_start', NULL, 'lists_slicing_start', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, 'LIST', 0, NULL, '[{"name": "START", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('class_methods_callnoreturn', NULL, 'class_methods_callnoreturn', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('classes_def', NULL, 'classes_def', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "METHODS", "type": "input_dummy"}]'::jsonb, '[{"name": "CLASS_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('classes_def_attribute_get', NULL, 'classes_def_attribute_get', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "ATTR_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('classes_def_attribute_set', NULL, 'classes_def_attribute_set', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, '[{"name": "ATTR_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('classes_def_method_set', NULL, 'classes_def_method_set', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, '[{"name": "METHOD_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('classes_object', NULL, 'classes_object', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "CLASS_NAME", "text": "MyClass", "type": "field_label"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('object_attribute_get', NULL, 'object_attribute_get', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "OBJECT_NAME", "type": "input_value"}]'::jsonb, '[{"name": "ATTR_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('object_attribute_set', NULL, 'object_attribute_set', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "OBJECT_NAME", "type": "input_value"}, {"name": "VALUE", "type": "input_value"}]'::jsonb, '[{"name": "ATTR_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('functions_defnoreturn', NULL, 'functions_defnoreturn', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "FUNC_STATEMENT", "type": "input_statement"}]'::jsonb, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('functions_defreturn', NULL, 'functions_defreturn', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "FUNC_STATEMENT", "type": "input_statement"}]'::jsonb, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('class_methods_defnoreturn', NULL, 'class_methods_defnoreturn', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "FUNC_STATEMENT", "type": "input_statement"}]'::jsonb, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('class_methods_defreturn', NULL, 'class_methods_defreturn', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "FUNC_STATEMENT", "type": "input_statement"}]'::jsonb, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('functions_callnoreturn', NULL, 'functions_callnoreturn', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('functions_callreturn', NULL, 'functions_callreturn', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('class_methods_callreturn', NULL, 'class_methods_callreturn', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('object_methods_callnoreturn', NULL, 'object_methods_callnoreturn', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "OBJECT_NAME", "type": "input_value"}]'::jsonb, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('object_methods_callreturn', NULL, 'object_methods_callreturn', 'custom', NULL, NULL, NULL, '{classes}', '{classes}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "OBJECT_NAME", "type": "input_value"}]'::jsonb, '[{"name": "FUNC_NAME", "text": "", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('tuples_get', NULL, 'tuples_get', 'custom', NULL, NULL, NULL, '{tuples}', '{tuples}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "ELEMENT_1", "type": "input_value"}, {"name": "ELEMENT_2", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('tuples_set', NULL, 'tuples_set', 'custom', NULL, NULL, NULL, '{tuples}', '{tuples}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "ELEMENT_1", "type": "input_value"}, {"name": "ELEMENT_2", "type": "input_value"}, {"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('controls_forEach_varInput', NULL, 'controls_forEach_varInput', 'custom', NULL, NULL, NULL, '{loops}', '{loops}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "VAR", "type": "input_value"}, {"name": "LIST", "type": "input_value", "check": "Array"}, {"name": "DO", "type": "input_statement"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('return_value', NULL, 'return_value', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('return_novalue', NULL, 'return_novalue', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('with', NULL, 'with', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "WITH", "type": "input_statement"}, {"name": "STATEMENT", "type": "input_statement"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('with_as', NULL, 'with_as', 'custom', NULL, NULL, NULL, '{functions}', '{functions}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "WITH", "type": "input_value"}, {"name": "AS", "type": "input_value"}, {"name": "STATEMENT", "type": "input_statement"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('augmented_assignment', NULL, 'augmented_assignment', 'custom', NULL, NULL, NULL, '{variables}', '{variables}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "VAR", "type": "input_value"}, {"name": "VALUE", "type": "input_value"}]'::jsonb, '[{"name": "OPERATOR", "type": "field_dropdown", "options": ["ADD_ASSIGN", "SUB_ASSIGN", "MUL_ASSIGN", "DIV_ASSIGN", "FLOOR_DIV_ASSIGN", "MOD_ASSIGN", "POW_ASSIGN", "AND_ASSIGN", "OR_ASSIGN", "XOR_ASSIGN", "LSHIFT_ASSIGN", "RSHIFT_ASSIGN"]}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('f_string', NULL, 'f_string', 'custom', NULL, NULL, NULL, '{text}', '{text,string,format}', 'custom', NULL, 0, 'String', 0, NULL, '[{"name": "TEMPLATE", "type": "input_dummy"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('break', NULL, 'break', 'custom', NULL, NULL, NULL, '{loops}', '{loops}', 'custom', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('continue', NULL, 'continue', 'custom', NULL, NULL, NULL, '{loops}', '{loops}', 'custom', NULL, 0, NULL, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_item_get', NULL, 'lists_item_get', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, 'ANY', 0, NULL, '[{"name": "LIST", "type": "input_value"}, {"name": "INDEX_1", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_item_set', NULL, 'lists_item_set', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_value"}, {"name": "INDEX_1", "type": "input_value"}, {"name": "VALUE", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_literal', NULL, 'lists_literal', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "LIST", "type": "input_dummy"}, {"name": "CLOSE_BRACKET", "type": "input_dummy"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('constants_literal', NULL, 'constants_literal', 'custom', NULL, NULL, NULL, '{variables}', '{variables}', 'custom', NULL, 0, NULL, 0, NULL, NULL, '[{"name": "CONSTANT", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('file', NULL, 'file', 'custom', NULL, NULL, NULL, '{files}', '{files}', 'custom', NULL, 0, 'String', 0, NULL, NULL, '[{"name": "FILE", "type": "field_input"}]'::jsonb, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_slicing_end', NULL, 'lists_slicing_end', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, 'LIST', 0, NULL, '[{"name": "END", "type": "input_value"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('lists_slicing_all', NULL, 'lists_slicing_all', 'custom', NULL, NULL, NULL, '{lists}', '{lists}', 'custom', NULL, 0, 'ANY', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL);
INSERT INTO blocks
("name", description, blk_type, item_type, py_import, params, optional_params, blk_categories, tags, "module", "version", premium_level, "output", display_order, import_alias, inputs, fields, blk_message, blk_code, contents, output_vars)
VALUES('dict_literal', NULL, 'dict_literal', 'custom', NULL, NULL, NULL, '{dicts}', '{dicts}', 'custom', NULL, 0, NULL, 0, NULL, '[{"name": "DICT", "type": "input_dummy"}, {"name": "CLOSE_BRACE", "type": "input_dummy"}]'::jsonb, NULL, NULL, NULL, NULL, NULL);

-- Insert built-in categories
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('data', 'Data', 'Data blocks', '#FFAE42', null, true, 5, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('datasets', '  Datasets', 'Datasets blocks', '#FFAE42', null, true, 10, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('data_loading', '  Data Loading', 'Data Loading blocks', '#FFAE42', null, true, 15, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('data_inspection', '  Data Inspection', 'Data Inspection blocks', '#FFAE42', null, true, 20, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('data_processing', '  Data Processing', 'Data Processing blocks', '#FFAE42', null, true, 30, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('visualization', 'Visualization', 'Data Visualization blocks', '#F3D643', null, true, 185, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('models', 'Models', 'Models', '#073376', null, true, 50, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('classification', '  Classification', 'Classification blocks', '#073376', null, true, 60, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('regression', '  Regression', 'Regression blocks', '#073376', null, true, 70, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('clustering', '  Clustering', 'Clustering blocks', '#073376', null, true, 80, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('image_processing', '  Image Processing', 'Image Processing blocks', '#073376', null, true, 90, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('natural_language_processing', '  Natural Language Processing', 'Natural Language Processing blocks', '#073376', null, true, 100, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('audio_voice_processing', '  Audio/Voice Processing', 'Audio/Voice Processing blocks', '#073376', null, true, 110, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('sequential_data_processing', '  Sequential Data Processing', 'Sequential Data Processing blocks', '#073376', null, true, 120, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('image_text_generation', '  Image/Text Generation', 'Image/Text Generation blocks', '#073376', null, true, 130, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('more', '  More...', 'More blocks', '#073376', null, true, 140, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('training', 'Training', 'Training blocks', '#046E94', null, true, 150, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('evaluation', 'Evaluation', 'Evaluation blocks', '#046E94', null, true, 160, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('prediction_inference', 'Prediction/Inference', 'Prediction/Inference blocks', '#29B2A0', null, true, 170, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('fine_tuning_optimization', 'Fine-tuning/Optimization', 'Fine-tuning/Optimization blocks', '#29B2A0', null, true, 180, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('utilities', 'Utilities', 'Utilities blocks', '#FFCC33', null, true, 190, null);
-- INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('basic', 'Basic Programming', 'Basic Programming blocks', '#C36721', null, true, 200, null);
-- INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('classes', 'Classes', 'Classes blocks', '#C36721', null, true, 220, null);
-- INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('functions', 'Functions', 'Functions blocks', '#FFAE42', null, true, 230, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('variables', 'Variables', 'Variables blocks', '#CC3366', 'VARIABLE', true, 240, null);
INSERT INTO categories  (name, display_name, description, colour, custom, is_visible, display_order, kind) VALUES ('flex', 'Flex', 'Flex blocks', '#8E24AA', null, true, 250, null);
