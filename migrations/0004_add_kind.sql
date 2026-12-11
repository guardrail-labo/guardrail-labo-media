-- フォーム種別: training（AI研修相談）/ experiment（実験リクエスト）/ contact（お問い合わせ）
-- 既存行は実験リクエストとして扱う。
ALTER TABLE experiment_requests ADD COLUMN kind TEXT NOT NULL DEFAULT 'experiment'
  CHECK (kind IN ('training', 'experiment', 'contact'));
