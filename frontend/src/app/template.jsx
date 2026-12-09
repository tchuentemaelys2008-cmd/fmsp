/* Re-monté à chaque navigation → petit fondu d'entrée entre les pages. */
export default function Template({ children }) {
  return <div className="page-enter">{children}</div>;
}
