-- RPC to match document chunks based on embedding similarity and tenant ID
CREATE OR REPLACE FUNCTION match_documents (
  query_embedding vector(768),
  match_count int DEFAULT 5,
  filter_tenant_id UUID DEFAULT NULL
) RETURNS TABLE (
  id UUID,
  content TEXT,
  url TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.content,
    d.url,
    d.metadata,
    (1 - (d.embedding <=> query_embedding))::FLOAT AS similarity
  FROM documents d
  WHERE d.tenant_id = filter_tenant_id
  ORDER BY d.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- RPC to lookup a query in the semantic cache
CREATE OR REPLACE FUNCTION match_semantic_cache (
  query_embedding vector(768),
  match_threshold float,
  filter_tenant_id UUID
) RETURNS TABLE (
  response TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sc.response,
    (1 - (sc.embedding <=> query_embedding))::FLOAT AS similarity
  FROM semantic_cache sc
  WHERE sc.tenant_id = filter_tenant_id
    AND (1 - (sc.embedding <=> query_embedding)) > match_threshold
  ORDER BY sc.embedding <=> query_embedding
  LIMIT 1;
END;
$$;
