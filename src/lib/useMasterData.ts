"use client";

import { useEffect, useState } from "react";
import { DEFAULT_MASTER_DATA, SiteMasterData } from "./event-data";
import { fetchMasterData } from "./storage";

export function useMasterData(): SiteMasterData {
  const [masterData, setMasterData] =
    useState<SiteMasterData>(DEFAULT_MASTER_DATA);

  useEffect(() => {
    let active = true;
    const sync = () => {
      fetchMasterData().then((data) => {
        if (active) setMasterData(data);
      });
    };

    sync();
    window.addEventListener("garteks-master-updated", sync);
    return () => {
      active = false;
      window.removeEventListener("garteks-master-updated", sync);
    };
  }, []);

  return masterData;
}
