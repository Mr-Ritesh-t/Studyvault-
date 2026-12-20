import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.studyvault.notes',
  appName: 'StudyVault',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
}

export default config
