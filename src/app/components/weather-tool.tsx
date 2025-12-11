"use client";

import { defineToolCallRenderer } from "@copilotkit/react-core/v2";
import { z } from "zod";

// ============================================================================
// Zod Schema for Weather Tool Args
// ============================================================================

const WeatherArgsSchema = z.object({
  location: z.string().describe("The location to get weather for"),
});

// ============================================================================
// Weather Card Component
// ============================================================================

function SunIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-14 h-14 text-yellow-200"
    >
      <circle cx="12" cy="12" r="5" />
      <path
        d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
        strokeWidth="2"
        stroke="currentColor"
      />
    </svg>
  );
}

function WeatherCard({
  location,
  status,
}: {
  location?: string;
  status: string;
}) {
  // Show loading state
  if (status === "executing" || status === "inProgress") {
    return (
      <div className="bg-blue-100 p-4 rounded-lg animate-pulse">
        <p className="text-blue-800">🌤️ Fetching weather for {location}...</p>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-xl mt-6 mb-4 max-w-md w-full">
      <div className="bg-white/20 p-4 w-full rounded-xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-white capitalize">
              {location}
            </h3>
            <p className="text-white">Current Weather</p>
          </div>
          <SunIcon />
        </div>

        <div className="mt-4 flex items-end justify-between">
          <div className="text-3xl font-bold text-white">70°F</div>
          <div className="text-sm text-white">Clear skies</div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/30">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-white/80 text-xs">Humidity</p>
              <p className="text-white font-medium">45%</p>
            </div>
            <div>
              <p className="text-white/80 text-xs">Wind</p>
              <p className="text-white font-medium">5 mph</p>
            </div>
            <div>
              <p className="text-white/80 text-xs">Feels Like</p>
              <p className="text-white font-medium">72°</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Tool Call Renderer Definition (V2 API Pattern)
// ============================================================================

export const weatherToolRenderer = defineToolCallRenderer({
  name: "get_weather",
  args: WeatherArgsSchema,
  render: ({ args, status }) => {
    return <WeatherCard location={args.location} status={status} />;
  },
});

// Export the component for direct use if needed
export { WeatherCard };
