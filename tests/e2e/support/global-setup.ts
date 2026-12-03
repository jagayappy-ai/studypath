import fs from 'node:fs';
import path from 'node:path';
import { AUTH_DIR, deleteTrackedUsers, signUp, storageState } from './accounts';

/**
 * One signed-in account per theme for the page checks. Each account keeps its
 * own theme in its profile, so light and dark runs never switch each other.
 */
export default async function globalSetup() {
  // Clean up after an earlier run that was stopped before teardown.
  await deleteTrackedUsers();
  fs.mkdirSync(AUTH_DIR, { recursive: true });
  for (const theme of ['light', 'dark'] as const) {
    const user = await signUp(`pages-${theme}`);
    const { error } = await user.client
      .from('profiles')
      .update({ theme, preferred_language: 'uz' })
      .eq('id', user.id);
    if (error) throw error;
    const compare = await user.client.from('compare_items').insert([
      { university_id: 'mit', position: 0 },
      { university_id: 'tuit', position: 1 },
    ]);
    if (compare.error) throw compare.error;
    fs.writeFileSync(
      path.join(AUTH_DIR, `${theme}.json`),
      JSON.stringify(storageState(user.session, { 'studypath.theme': theme })),
    );
  }
}
