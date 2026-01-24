// Thin wrapper page - actual logic is in modules/cms/views/CMSView
import { CMSView } from '../modules/cms/views/CMSView';

export function CMS() {
  return <CMSView />;
}

export default CMS;
