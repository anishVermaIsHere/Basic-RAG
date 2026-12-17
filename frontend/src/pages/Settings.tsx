import { useState } from "react";
import { Button, Input, Card } from "../components/ui";
import { toast } from "sonner";
import appConfig from "@/config/config";


export default function Settings() {
  const [url, setUrl] = useState(import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api");
  return (
    <div className="mx-auto space-y-6 p-4 md:p-7">
      <div>
        <h2 className="text-2xl font-semibold">Settings</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          system app and user settings
        </p>
      </div>
      
    </div>
  );
}
