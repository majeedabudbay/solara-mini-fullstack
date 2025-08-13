-- Initialize campaigns database
CREATE DATABASE IF NOT EXISTS campaigns;

-- Connect to campaigns database
\c campaigns;

-- Create campaigns table
CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" VARCHAR(255) DEFAULT 'demo-user',
    prompt TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'pending',
    "generatedText" TEXT,
    "imagePath" VARCHAR(500),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_campaigns_user_id ON campaigns("userId");
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON campaigns("createdAt");

-- Insert some sample data for testing
INSERT INTO campaigns (prompt, status, "generatedText", "createdAt") VALUES
('Create a blog post about sustainable living', 'completed', 'Sustainable living is about making conscious choices that reduce our environmental impact...', NOW() - INTERVAL '2 hours'),
('Generate an image of a futuristic city', 'completed', 'A futuristic cityscape with flying cars and neon lights...', NOW() - INTERVAL '1 hour'),
('Write about the benefits of meditation', 'processing', NULL, NOW() - INTERVAL '30 minutes'),
('Design a logo for a tech startup', 'pending', NULL, NOW() - INTERVAL '15 minutes')
ON CONFLICT DO NOTHING;

-- Show the created table
\d campaigns;

-- Show sample data
SELECT * FROM campaigns ORDER BY "createdAt" DESC;