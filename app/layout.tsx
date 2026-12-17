import "./globals.css"
export const metadata={
 title:"Gangus Garage | Car Detailing",
 description:"Follow a Rolls-Royce Spectre from road grime to a mirror finish. Explore the hand wash, paint correction and ceramic coating, then request a quote from Gangus Garage.",
 icons:{icon:'/favicon.svg'}
}
export const viewport={width:"device-width",initialScale:1,viewportFit:"cover",themeColor:"#090909"}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
