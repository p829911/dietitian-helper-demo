// The clinic theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in clinic.settings.json and the generated clinic.settings.ts;
// change them with `astryx experimental theme editor set clinic ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {clinicSettings} from './clinic.settings';

export const clinicTheme = defineTheme({
  extends: clinicSettings,
  name: 'clinic',
});
