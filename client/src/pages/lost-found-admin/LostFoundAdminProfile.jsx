import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import DashboardLayout from '../../layouts/DashboardLayout';
import HeroBanner from '../../components/HeroBanner';
import { IconShield, IconSparkles } from '../../components/Icons';
import { lostFoundApi } from '../../utils/lostFoundApi';

const LostFoundAdminProfile = () => {
  const { user, token } = useSelector((state) => state.auth);
  const [aiHealth, setAiHealth] = useState(null);

  useEffect(() => {
    lostFoundApi
      .getAIHealth(token)
      .then((res) => setAiHealth(res.data.data))
      .catch(() => setAiHealth({ reachable: false }));
  }, [token]);

  const weights = aiHealth?.configuredWeights || {
    visual: 0.75,
    category: 0.1,
    color: 0.05,
    description: 0.05,
    context: 0.05,
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <HeroBanner
          icon={<IconShield className="w-6 h-6" />}
          titlePrefix="Department"
          titleHighlight="Profile"
          subtitle="Lost & Found Administrator identity, isolated RBAC scope, and local OpenCLIP engine diagnostics."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#0b2113] text-[#a8e86b] font-extrabold text-xl flex items-center justify-center">
                {user?.name?.charAt(0)?.toUpperCase() || 'L'}
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#111c14]">{user?.name}</h2>
                <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#e6f5d5] text-[#286313]">
                  LOST_FOUND_ADMIN
                </span>
              </div>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#faf9f5]">
                <p className="text-[10px] font-bold uppercase text-gray-400">Email</p>
                <p className="font-bold text-[#111c14] mt-0.5">{user?.email}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#faf9f5]">
                <p className="text-[10px] font-bold uppercase text-gray-400">Department Scope</p>
                <p className="font-bold text-[#111c14] mt-0.5">
                  Independent Lost &amp; Found Operations (No Event Creation / Main Admin Access)
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#ebe9e1] p-6 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-[#111c14] flex items-center gap-2">
              <IconSparkles className="w-4 h-4 text-[#3e8c22]" /> Local AI Engine Status
            </h3>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between p-3 rounded-xl bg-[#faf9f5]">
                <span className="text-[#536056]">Service Status</span>
                <span className={`font-bold ${aiHealth?.reachable ? 'text-[#286313]' : 'text-amber-700'}`}>
                  {aiHealth?.reachable ? 'Online (Local FastAPI)' : 'Offline (Start ai-service)'}
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#faf9f5]">
                <span className="text-[#536056]">Model</span>
                <span className="font-mono font-bold text-[#111c14]">
                  {aiHealth?.model || 'OpenCLIP ViT-B-32'}
                </span>
              </div>
              <div className="flex justify-between p-3 rounded-xl bg-[#faf9f5]">
                <span className="text-[#536056]">Compute Device</span>
                <span className="font-mono font-bold text-[#111c14]">
                  {aiHealth?.device ? `${aiHealth.device.toUpperCase()} (FP16: ${aiHealth.fp16 ? 'Yes' : 'No'})` : 'CUDA / CPU'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#faf9f5]">
                <p className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">
                  Configurable Ranking Weights
                </p>
                <p className="font-semibold text-[#111c14]">
                  Visual {Math.round(weights.visual * 100)}% • Category {Math.round(weights.category * 100)}% • Color {Math.round(weights.color * 100)}% • Description {Math.round(weights.description * 100)}% • Location/Event {Math.round(weights.context * 100)}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default LostFoundAdminProfile;
