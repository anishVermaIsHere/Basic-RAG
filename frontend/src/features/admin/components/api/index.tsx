import { Card, Input, Button } from "@/components/ui";
import appConfig from "@/config/config";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getHealth } from "@/services/apis/api";

const APIDiagnostics = () => {
  const { isPending, data } = useQuery({
    queryKey: ["health"],
    queryFn: getHealth,
  });

  const healthResponse = data?.data;
  const services = healthResponse?.services; 
  const apiVersion = healthResponse?.api_version;

  const [url, setUrl] = useState(import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api");
  const [healthData, setHealthData] = useState()
  
  const [routes, setRoutes] = useState([
    {
      method: "GET",
      route: "/health",
      status: "200 OK",
      latency: "14 ms",
      authRequired: false,
    },
    {
      method: "GET",
      route: "/documents",
      status: "200 OK",
      latency: "39 ms",
      authRequired: true,
    },
    {
      method: "GET",
      route: "/collections",
      status: "200 OK",
      latency: "28 ms",
      authRequired: true,
    },
    {
      method: "GET",
      route: "/sources",
      status: "200 OK",
      latency: "31 ms",
      authRequired: true,
    },
  ]);

  return (
    <div className="mx-auto space-y-6 p-4 md:p-7">
      <div>
        <h2 className="text-2xl font-semibold">API Diagnostics</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Backend integration and frontend behavior.
        </p>
      </div>
      <Card className="p-6">
        <div className="flex justify-between items-center">
          <h3 className="font-semibold">Service & Health Checks</h3>
          <Button
            className="mt-4"
            onClick={() => toast.success("All services has been refreshed")}
          >
            Refesh All
          </Button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <div className="mb-4 text-sm">API Version: {apiVersion}</div>
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Latency</th>
                <th className="px-4 py-3">Detail</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{'Backend'}</td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs font-medium ${
                        services?.backend?.status === "healthy"
                          ? "bg-green-500/10 text-green-600"
                          : "bg-yellow-500/10 text-yellow-600"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          services?.backend?.status === "healthy"
                            ? "bg-green-500"
                            : "bg-yellow-500"
                        }`}
                      />
                      {services?.backend?.status}
                    </span>
                  </td>

                  <td className="px-4 py-3 font-mono">{services?.backend?.latency_ms}</td>

                  <td className="px-4 py-3 text-muted-foreground">
                    {services?.backend?.detail}
                  </td>
              </tr>

              <tr className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{'Database'}</td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs font-medium ${
                        services?.database?.status === "healthy"
                          ? "bg-green-500/10 text-green-600"
                          : "bg-yellow-500/10 text-yellow-600"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          services?.database?.status === "healthy"
                            ? "bg-green-500"
                            : "bg-yellow-500"
                        }`}
                      />
                      {services?.database?.status}
                    </span>
                  </td>

                  <td className="px-4 py-3 font-mono">{services?.database?.database}</td>

                  <td className="px-4 py-3 text-muted-foreground">
                    {services?.database?.database}
                  </td>
              </tr>

              <tr className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{'LLM'}</td>

                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-2 py-1 text-xs font-medium ${
                        services?.llm?.status === "healthy"
                          ? "bg-green-500/10 text-green-600"
                          : "bg-yellow-500/10 text-yellow-600"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          services?.llm?.status === "healthy"
                            ? "bg-green-500"
                            : "bg-yellow-500"
                        }`}
                      />
                      {services?.llm?.status}
                    </span>
                  </td>

                  <td className="px-4 py-3 font-mono"></td>

                  <td className="px-4 py-3 text-muted-foreground">
                    {services?.llm?.provider_status}
                  </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
      <Card className="p-6">
        <h3 className="font-semibold">Base URL</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Set this in .env for deployments. This field is only a browser-side
          convenience.
        </p>
        <Input
          className="mt-5 pointer-events-none bg-gray-100"
          value={url}
          onChange={(e: any) => setUrl(e.target.value)}
          disabled
        />
        <Button
          className="mt-4"
          onClick={() =>
            toast.success("Saved locally. Update .env to make it permanent.")
          }
          disabled
        >
          Save
        </Button>
      </Card>
      <Card className="p-6">
        <h3 className="font-semibold">API Endpoints & Routes</h3>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-muted-foreground">
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Route</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Latency</th>
                <th className="px-4 py-3">Auth Required</th>
              </tr>
            </thead>

            <tbody>
              {routes.map((x) => (
                <tr key={x.route} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <span className="rounded bg-blue-500/10 px-2 py-1 text-xs font-semibold text-blue-500">
                      {x.method}
                    </span>
                  </td>

                  <td className="px-4 py-3 font-mono font-medium">{x.route}</td>

                  <td className="px-4 py-3">
                    <span className="rounded-full bg-green-500/10 px-2 py-1 text-xs font-medium text-green-600">
                      {x.status}
                    </span>
                  </td>

                  <td className="px-4 py-3 font-mono">{x.latency}</td>

                  <td className="px-4 py-3">
                    {x.authRequired ? (
                      <span className="text-green-600">Yes</span>
                    ) : (
                      <span className="text-muted-foreground">No</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold">Expected API surface</h3>
        <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          {[
            "POST /auth/login",
            "POST /chat",
            "GET /documents",
            "POST /documents/upload",
            "DELETE /documents/:id",
            "GET /sources",
            "GET /collections",
          ].map((x) => (
            <div className="rounded-xl bg-muted p-4" key={x}>
              {x}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default APIDiagnostics;
