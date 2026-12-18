import type { ReactNode } from 'react';

const VERTICAL_WOOD_BG = "url('/images/bookshelf-wood-vertical.jpg')";
const HORIZONTAL_WOOD_BG = "url('/images/bookshelf-wood-horizontal.jpg')";

interface BookshelfCabinetProps {
  /** 各段（上から順）の棚板上に配置するコンテンツ */
  rows: ReactNode[];
}

/**
 * スマホ閲覧用の木目調本棚キャビネット枠（天板・左右側板・背板・棚板・底枠）
 */
export function BookshelfCabinet({ rows }: BookshelfCabinetProps) {
  return (
    <div className="relative min-h-full rounded-lg overflow-hidden shadow-[0_8px_20px_rgba(45,20,4,0.28)] flex flex-col">
      {/* 上部の天板フレーム */}
      <div
        aria-hidden="true"
        className="h-3 shrink-0 border-b border-[#633613]/70 shadow-[0_4px_8px_rgba(32,14,2,0.45)] relative z-20"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(255,235,200,0.22), rgba(70,32,8,0.28)), ${HORIZONTAL_WOOD_BG}`,
          backgroundSize: '340px 340px',
        }}
      />

      {/* 本体（左右の側板 + 背板 + 棚段） */}
      <div className="flex-1 flex min-h-0">
        {/* 左の側板 */}
        <div
          aria-hidden="true"
          className="w-3 shrink-0 border-r border-[#6b3c17]/65 shadow-[inset_-2px_0_4px_rgba(35,16,3,0.35),3px_0_8px_rgba(32,14,2,0.35)] relative z-20"
          style={{
            backgroundImage: `linear-gradient(to right, rgba(70,32,8,0.25), rgba(255,235,200,0.12) 60%, rgba(45,20,4,0.28)), ${VERTICAL_WOOD_BG}`,
            backgroundSize: '320px 320px',
          }}
        />

        {/* 内側：縦木目の背板と棚段 */}
        <div
          className="flex-1 flex flex-col min-w-0"
          style={{
            backgroundColor: '#b77f4a',
            backgroundImage: `linear-gradient(90deg, rgba(45,20,4,0.22) 0%, transparent 10%, transparent 90%, rgba(45,20,4,0.24) 100%), ${VERTICAL_WOOD_BG}`,
            backgroundSize: '100% 100%, 340px 340px',
          }}
        >
          {rows.map((rowContent, rowIndex) => (
            <div key={rowIndex} className="flex-1 flex flex-col">
              <div className="relative flex-1 min-h-[164px] px-3.5 pt-5 pb-[10px] flex flex-col justify-end">
                {/* 上段の棚板からの影 */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-black/45 via-black/15 to-transparent"
                />

                {/* 奥行きのある棚板（上面：本の底面が乗る水平面） */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[22px] z-10 border-t border-[#5a2f0e]/40 shadow-[inset_0_5px_8px_-3px_rgba(38,16,3,0.4)]"
                  style={{
                    backgroundImage: `linear-gradient(to bottom, rgba(48,22,5,0.28) 0%, rgba(255,244,224,0.18) 65%, rgba(255,248,232,0.3) 100%), ${HORIZONTAL_WOOD_BG}`,
                    backgroundSize: '340px 340px',
                    backgroundPosition: `0 ${(rowIndex * 97) % 240}px`,
                  }}
                />

                {rowContent}
              </div>

              {/* 棚板の前面エッジ */}
              <div
                aria-hidden="true"
                className="h-3.5 shrink-0 relative z-20 border-t border-[#ffebca]/70 border-b border-[#5b3112]/70 shadow-[0_10px_16px_-3px_rgba(24,10,2,0.58)]"
                style={{
                  backgroundImage: `linear-gradient(to bottom, rgba(255,240,210,0.22) 0%, rgba(120,62,18,0.12) 55%, rgba(42,18,3,0.38) 100%), ${HORIZONTAL_WOOD_BG}`,
                  backgroundSize: '340px 340px',
                  backgroundPosition: `${(rowIndex * 61) % 200}px ${(rowIndex * 83) % 240}px`,
                }}
              />
            </div>
          ))}
        </div>

        {/* 右の側板 */}
        <div
          aria-hidden="true"
          className="w-3 shrink-0 border-l border-[#6b3c17]/65 shadow-[inset_2px_0_4px_rgba(35,16,3,0.35),-3px_0_8px_rgba(32,14,2,0.35)] relative z-20"
          style={{
            backgroundImage: `linear-gradient(to left, rgba(70,32,8,0.25), rgba(255,235,200,0.12) 60%, rgba(45,20,4,0.28)), ${VERTICAL_WOOD_BG}`,
            backgroundSize: '320px 320px',
            backgroundPosition: '120px 0',
          }}
        />
      </div>

      {/* 下部の底枠トリム */}
      <div
        aria-hidden="true"
        className="h-2.5 shrink-0 border-t border-[#e8bc86]/40 relative z-20"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(80,38,10,0.2), rgba(40,16,3,0.45)), ${HORIZONTAL_WOOD_BG}`,
          backgroundSize: '340px 340px',
          backgroundPosition: '80px 40px',
        }}
      />
    </div>
  );
}
