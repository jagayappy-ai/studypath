import { deleteTrackedUsers } from './accounts';

export default async function globalTeardown() {
  const { deleted, failed } = await deleteTrackedUsers();
  console.log(`Deleted ${deleted} test account(s).`);
  if (failed.length) throw new Error(`Could not delete test accounts:\n${failed.join('\n')}`);
}
