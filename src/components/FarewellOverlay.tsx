import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw } from 'lucide-react';
import { LogoMark } from './LogoMark';

interface FarewellOverlayProps {
  isOpen: boolean;
  profileName: string;
  doneCount: number;
  halfCount: number;
  streakCount: number;
  totalMinutes: number;
  onReturn: () => void;
}

export const FarewellOverlay: React.FC<FarewellOverlayProps> = ({
  isOpen,
  profileName,
  doneCount,
  halfCount,
  streakCount,
  totalMinutes,
  onReturn,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          role="dialog"
          aria-modal="true"
          aria-label="Màn hình tạm biệt khi tắt ứng dụng"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 bg-[#171513]/95 text-[#F6F2EA] backdrop-blur-md text-center"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl w-full space-y-6"
          >
            <div className="flex justify-center">
              <LogoMark className="w-20 h-20 rounded-2xl" />
            </div>

            <div className="space-y-2">
              <p className="font-ui-body text-sm tracking-wide text-[#C9C0B4]">
                LumenStudy · Hẹn gặp lại bạn nhé,
              </p>
              <h2 className="font-name-display text-5xl sm:text-6xl font-bold text-white" style={{ textWrap: 'balance' }}>
                Tạm biệt {profileName}
              </h2>
              <p className="font-ui-body text-sm text-[#C9C0B4] pt-2">
                Dữ liệu học tập đã được lưu giữ an toàn. Nghỉ ngơi thật tốt!
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
              <div>
                <p className="text-[#AEA599]">Hoàn thành</p>
                <p className="text-lg font-semibold tabular-nums text-white mt-0.5">
                  {doneCount} bài
                </p>
              </div>
              <div>
                <p className="text-[#AEA599]">Đang làm 50%</p>
                <p className="text-lg font-semibold tabular-nums text-white mt-0.5">
                  {halfCount} bài
                </p>
              </div>
              <div>
                <p className="text-[#AEA599]">Chuỗi · Tập trung</p>
                <p className="text-lg font-semibold tabular-nums text-white mt-0.5">
                  {streakCount}d · {totalMinutes}p
                </p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onReturn}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium bg-[#F6F2EA] text-[#231F1B] hover:bg-white transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Quay lại học tiếp
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
