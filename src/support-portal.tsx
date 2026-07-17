import { List, ActionPanel, Action, Icon, LocalStorage, showToast, Toast } from "@raycast/api";
import { useExec } from "@raycast/utils";
import { useEffect, useState } from "react";

type District = {
  display_name: string;
  logo_url: string;
  root_url: string;
  subdomain: string;
};

const CACHE_KEY = "districts_cache";
const CACHE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

async function getCachedDistricts(): Promise<District[] | null> {
  const cache = await LocalStorage.getItem(CACHE_KEY);
  if (!cache) return null;
  try {
    const { districts, timestamp } = JSON.parse(cache as string);
    if (Date.now() - timestamp < CACHE_EXPIRY_MS) {
      return districts;
    }
  } catch {
    // corrupted cache
    return null;
  }
  return null;
}

async function setCachedDistricts(districts: District[]) {
  await LocalStorage.setItem(
    CACHE_KEY,
    JSON.stringify({ districts, timestamp: Date.now() })
  );
}

function sortDistrictsAlphabetically(districts: District[]): District[] {
  return districts.slice().sort((a, b) =>
    a.display_name.localeCompare(b.display_name, undefined, { sensitivity: "base" })
  );
}

export default function Command() {
  const [districts, setDistricts] = useState<District[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      let cached = await getCachedDistricts();
      if (cached) {
        setDistricts(sortDistrictsAlphabetically(cached));
        setLoading(false);
      } else {
        fetch("https://config.arux.app/districts")
          .then((res) => res.json())
          .then(async (data) => {
            const sorted = sortDistrictsAlphabetically(data);
            setDistricts(sorted);
            await setCachedDistricts(sorted);
            setLoading(false);
          })
          .catch(() => setLoading(false));
      }
    }
    fetchData();
  }, []);

  return (
    <List isLoading={loading} searchBarPlaceholder="Search districts...">
      {loading ? (
        <List.Item title="Loading districts..." />
      ) : (
        districts.map((district) => (
          <List.Item
            key={district.root_url}
            title={district.display_name}
            subtitle={district.subdomain}
            icon={district.logo_url || Icon.Circle}
            keywords={[district.subdomain]}
            actions={
              <ActionPanel>
                <Action.OpenInBrowser
                  title="Open Admin Side"
                  url={`https://${district.root_url}/admin`}
                />
                <Action.OpenInBrowser
                  title="Open Public Side"
                  url={`https://${district.root_url}`}
                  shortcut={{ modifiers: ["opt"], key: "return" }}
                />
              </ActionPanel>
            }
          />
        ))
      )}
    </List>
  );
}