CREATE TABLE request_notification_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_reported_id INTEGER NOT NULL CHECK (last_reported_id >= 0)
);
INSERT INTO request_notification_state (id, last_reported_id) VALUES (1, 0);
