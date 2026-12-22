USE teamflow;

INSERT INTO users (full_name,email,password_hash) VALUES
('Alex Morgan','alex@teamflow.local','$2b$12$MYC81J/CrlyU4.1nGa9jcembKoxAA2lqSAWJeoMk4sT11TfIRU4Xa'),
('Jordan Lee','jordan@teamflow.local','$2b$12$MYC81J/CrlyU4.1nGa9jcembKoxAA2lqSAWJeoMk4sT11TfIRU4Xa'),
('Sam Rivera','sam@teamflow.local','$2b$12$MYC81J/CrlyU4.1nGa9jcembKoxAA2lqSAWJeoMk4sT11TfIRU4Xa')
ON DUPLICATE KEY UPDATE full_name=VALUES(full_name);

INSERT IGNORE INTO workspaces (id,name,description,owner_id) VALUES
(1,'Acme Product Team','The central workspace for product delivery.',1);
INSERT IGNORE INTO workspace_members (workspace_id,user_id,role) VALUES
(1,1,'Admin'),(1,2,'Project Manager'),(1,3,'Member');

INSERT IGNORE INTO projects (id,workspace_id,name,description,status,start_date,due_date,owner_id) VALUES
(1,1,'Website Redesign','Refresh the marketing site and improve conversion.','Active','2026-01-05','2026-03-30',1),
(2,1,'Mobile Application','Build the first release of the companion mobile app.','Planning','2026-02-01','2026-05-15',2),
(3,1,'Internal Analytics','Create internal reporting dashboards.','Active','2026-01-15','2026-04-15',1);

INSERT IGNORE INTO project_members (project_id,user_id,role) VALUES
(1,1,'Admin'),(1,2,'Project Manager'),(1,3,'Member'),
(2,1,'Admin'),(2,2,'Project Manager'),(2,3,'Member'),
(3,1,'Admin'),(3,2,'Member'),(3,3,'Member');

INSERT IGNORE INTO tasks (id,project_id,title,description,assigned_to,created_by,priority,status,start_date,due_date) VALUES
(1,1,'Finalize homepage copy','Review and approve final homepage messaging.',2,1,'High','In Progress','2026-02-01','2026-12-28'),
(2,1,'Create responsive components','Implement reusable responsive page components.',3,1,'Medium','To Do','2026-02-10','2026-12-31'),
(3,1,'QA design implementation','Compare implementation against approved designs.',3,2,'High','In Review','2026-02-15','2026-12-24'),
(4,2,'Define navigation architecture','Document primary mobile navigation patterns.',2,1,'Critical','In Progress','2026-02-05','2026-12-30'),
(5,2,'Set up API client','Create typed HTTP client and environment configuration.',3,2,'Medium','To Do','2026-02-12','2027-01-10'),
(6,3,'Build usage dashboard','Create charts for weekly product usage.',3,1,'High','Blocked','2026-02-01','2026-12-20'),
(7,3,'Publish reporting metrics','Document and publish dashboard metric definitions.',2,1,'Low','Completed','2026-01-20','2026-12-15');

INSERT IGNORE INTO comments (task_id,user_id,content) VALUES
(1,1,'Please include the updated product positioning.'),
(1,2,'Draft is ready for stakeholder review.'),
(3,3,'The desktop comparison is complete.');

INSERT IGNORE INTO activity_logs (workspace_id,user_id,entity_type,entity_id,action,description) VALUES
(1,1,'task',1,'updated','Homepage copy moved to In Progress'),
(1,2,'task',4,'updated','Navigation architecture task assigned'),
(1,3,'comment',3,'created','Added a QA comment');
