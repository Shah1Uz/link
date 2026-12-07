import React from "react";
import { redirect } from "next/navigation";
import { verifyAdminSession } from "@/lib/auth";
import { AdminSidebar } from "@/components/layout/admin-sidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await verifyAdminSession();

  if (!admin) {
    redirect("/sign-in?admin=required");
  }

  return (
    <div className="relative isolate flex min-h-screen bg-[#f3f3f1] text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100">
      <AdminSidebar
        admin={{
          name: admin.name,
          email: admin.email,
          role: admin.role,
          avatarUrl: admin.avatar || admin.profile?.avatarUrl || null,
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <main id="admin-main" className="flex-1 pb-16">
          {children}
        </main>
      </div>
    </div>
  );
}
