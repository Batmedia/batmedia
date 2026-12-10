"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AutoRefresh({ every }: { every: number }) {
  const router = useRouter();
  useEffect(() => { const id = setInterval(() => router.refresh(), every); return () => clearInterval(id); }, [every, router]);
  return null;
}
