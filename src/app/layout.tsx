import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: { default: 'News From The Stage | Musicals', template: '%s | News From The Stage' }, description: 'News From The Stage: een website over musicals, musicalnieuws, komende producties en fun facts.' };
export default function RootLayout({ children }: { children: React.ReactNode }) { return <html lang="nl"><body>{children}</body></html>; }
