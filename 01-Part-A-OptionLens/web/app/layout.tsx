import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'OptionLens | Options analysis',description:'Explore option strategy risk from a chain snapshot.'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
