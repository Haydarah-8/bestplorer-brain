import "./globals.css"
import "./doc-tabs.css"
import "./note-editor.css"
import "./reader.css"
import "./studio.css"
import "./palette.css"
import "./diagram.css"
import "./explorer.css"
import "./desktop.css"
export const metadata={title:'Bestplorer Brain',description:'Bestplorer project workspace',robots:{index:false,follow:false},icons:{icon:'/favicon.svg'}}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="en-GB"><body>{children}</body></html>
}
