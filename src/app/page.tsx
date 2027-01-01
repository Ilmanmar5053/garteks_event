"use client";

import Navbar from "@/components/Navbar";
import HeroCountdown from "@/components/HeroCountdown";
import VenueDashboard from "@/components/VenueDashboard";
import MemoryGallerySection from "@/components/MemoryGallerySection";
import RundownSection from "@/components/RundownSection";
import DoorprizeSection from "@/components/DoorprizeSection";
import CommitteeAndRules from "@/components/CommitteeAndRules";
import SurveyRsvpSection from "@/components/SurveyRsvpSection";
import PostEventSection from "@/components/PostEventSection";
import { useMasterData } from "@/lib/useMasterData";

export default function Home() {
  const master = useMasterData();
  const activeLogo =
    master.eventMeta.anniversaryLogoUrl || "/logo-garteks.png";

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar logoUrl={master.eventMeta.anniversaryLogoUrl} />

      <main className="flex-1 pt-[58px]">
        <HeroCountdown
          meta={master.eventMeta}
          prepTimeline={master.prepTimeline}
          totalMembers={master.registeredMembers.length}
        />
        <VenueDashboard meta={master.eventMeta} zones={master.venueZones} />
        <MemoryGallerySection photos={master.memoryGallery} />
        <RundownSection rundown={master.rundown} />
        <DoorprizeSection doorprizes={master.doorprizes} />
        <CommitteeAndRules
          committee={master.committee}
          rules={master.rules}
        />
        <SurveyRsvpSection
          registeredMembers={master.registeredMembers}
          meta={master.eventMeta}
        />
        <PostEventSection albums={master.postEventAlbums} />
      </main>

      <footer className="border-t border-teal-900/10 bg-white py-10 text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src={activeLogo}
              alt="Logo Serikat Buruh Garteks"
              className="h-9 w-auto object-contain"
            />
            <div>
              <p className="font-display text-sm font-bold text-[#14532D]">
                {master.eventMeta.title}
              </p>
              <p className="text-xs text-slate-500">
                {master.eventMeta.tagline}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Portal Resmi Panitia Pelaksana • Serikat Buruh Garteks
          </p>
        </div>
      </footer>
    </div>
  );
}
