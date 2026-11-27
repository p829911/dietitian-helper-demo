// The nutri theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in nutri.settings.json and the generated nutri.settings.ts;
// change them with `astryx experimental theme editor set nutri ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {nutriSettings} from './nutri.settings';

export const nutriTheme = defineTheme({
  extends: nutriSettings,
  name: 'nutri',
});
