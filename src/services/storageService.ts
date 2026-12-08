import { requireSupabaseClient } from './supabaseClient';

const ISSUE_MEDIA_BUCKET = 'issue-attachments';

export const storageService = {
  async uploadIssueAttachment(file: File, userId: string): Promise<string> {
    const client = requireSupabaseClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const objectPath = `${userId}/${Date.now()}-${safeName}`;

    const { error } = await client.storage.from(ISSUE_MEDIA_BUCKET).upload(objectPath, file, {
      cacheControl: '3600',
      upsert: false,
    });

    if (error) throw error;

    const { data } = client.storage.from(ISSUE_MEDIA_BUCKET).getPublicUrl(objectPath);
    return data.publicUrl;
  },
};
