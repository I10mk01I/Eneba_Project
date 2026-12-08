import { useEffect, useState } from "react";
import './App.css'

function App() {
  const [status, useStatus] = useState("checking...");

  useEffect(() => {
    fetch("/api/health")
    .then((res) => res.json())
    .then((data: { database: string }) => useStatus(data.database))
    .catch(() => useState("API unreachable"));

  }, [])
  return (
    <main className="min-h-screen grid place-content-cetner text-center">
      <h1 className="text-3x1 font-bold">Marketplace</h1>
      <p className="mt-2">Database: {status}</p>
    </main>
  )
}

export default App
