import type { CareerRecommendation } from '@careerpilot/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

interface CareerDetailModalProps {
  career: CareerRecommendation | null;
  onClose: () => void;
  onSelectTarget: (roleTitle: string) => void;
}

export function CareerDetailModal({
  career,
  onClose,
  onSelectTarget,
}: CareerDetailModalProps) {
  return (
    <Modal
      open={Boolean(career)}
      onOpenChange={(open) => !open && onClose()}
      title={career?.title || ''}
      description={career?.category}
    >
      {career && (
        <div className="space-y-4 text-sm text-slate-300">
          <p>{career.description}</p>
          {career.isAiEstimate && (
            <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3 text-xs">
              <strong className="text-violet-300">Why AI recommended this:</strong>{' '}
              {career.reasoning}
            </div>
          )}
          <div>
            <h3 className="mb-1.5 font-semibold text-white">Required Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {career.requiredSkills.map((s) => (
                <Badge key={s} variant="blue">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-white">Recommended Qualifications</h3>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
              {career.recommendedQualifications.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-white">Learning Requirements</h3>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
              {career.learningRequirements.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-1 font-semibold text-white">Suggested Projects</h3>
              <ul className="list-disc space-y-1 pl-5 text-xs text-slate-300">
                {career.suggestedProjects.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-1 font-semibold text-white">Alternative Pathways</h3>
              <div className="flex flex-wrap gap-1.5">
                {career.alternativePathways.map((alt) => (
                  <Badge key={alt}>{alt}</Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button
              onClick={() => {
                onSelectTarget(career.title);
                onClose();
              }}
            >
              Set as My Target Career
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
