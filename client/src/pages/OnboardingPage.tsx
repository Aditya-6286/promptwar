import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { ProficiencyLevel, SkillEntry, StudentProfile } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { parseCommaSeparatedList } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import {
  OnboardingAcademicStep,
  OnboardingCareerStep,
  OnboardingLearningStep,
} from '@/components/onboarding/OnboardingStepForms';

export function OnboardingPage() {
  const { user, profile, setProfile, refreshProfile } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = React.useState(1);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState('');

  const [name, setName] = React.useState(profile?.name || user?.displayName || '');
  const [email, setEmail] = React.useState(profile?.email || user?.email || '');
  const [college, setCollege] = React.useState(profile?.college || '');
  const [degree, setDegree] = React.useState(profile?.degree || 'B.Tech / B.E.');
  const [department, setDepartment] = React.useState(profile?.department || '');
  const [academicYear, setAcademicYear] = React.useState(profile?.academicYear || '3rd Year');
  const [graduationYear, setGraduationYear] = React.useState(profile?.graduationYear || '2027');

  const [targetCareerRole, setTargetCareerRole] = React.useState(profile?.targetCareerRole || '');
  const [interestsText, setInterestsText] = React.useState(
    profile?.careerInterests.join(', ') || '',
  );
  const [preferredRolesText, setPreferredRolesText] = React.useState(
    profile?.preferredJobRoles.join(', ') || '',
  );
  const [industriesText, setIndustriesText] = React.useState(
    profile?.preferredIndustries.join(', ') || '',
  );
  const [experienceLevel, setExperienceLevel] = React.useState<StudentProfile['experienceLevel']>(
    profile?.experienceLevel || 'some_projects',
  );
  const [careerAmbitions, setCareerAmbitions] = React.useState(profile?.careerAmbitions || '');
  const [skills, setSkills] = React.useState<SkillEntry[]>(
    profile?.existingSkills.length
      ? profile.existingSkills
      : [{ name: 'Communication', level: 'intermediate', source: 'self_reported' }],
  );
  const [newSkillName, setNewSkillName] = React.useState('');
  const [newSkillLevel, setNewSkillLevel] = React.useState<ProficiencyLevel>('beginner');

  const [learningPrefsText, setLearningPrefsText] = React.useState(
    profile?.learningPreferences.join(', ') || 'Hands-on Projects, Video Courses',
  );
  const [studyHours, setStudyHours] = React.useState(
    String(profile?.availableStudyHoursPerWeek || 10),
  );
  const [resourcesText, setResourcesText] = React.useState(
    profile?.preferredLearningResources.join(', ') || 'Official Documentation, Coursera',
  );
  const [certificationsText, setCertificationsText] = React.useState(
    profile?.existingCertifications.join(', ') || '',
  );
  const [projectsText, setProjectsText] = React.useState(
    profile?.previousProjects.join(', ') || '',
  );

  const addSkill = () => {
    const trimmed = newSkillName.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      pushToast({ type: 'info', title: 'Skill already added' });
      return;
    }
    setSkills((prev) => [
      ...prev,
      { name: trimmed, level: newSkillLevel, source: 'self_reported', verified: false },
    ]);
    setNewSkillName('');
  };

  const handleSubmit = async () => {
    if (!name.trim() || !college.trim() || !department.trim()) {
      pushToast({
        type: 'error',
        title: 'Missing academic details',
        description: 'Please fill in your name, college, and department in Step 1.',
      });
      setStep(1);
      return;
    }

    setSaveError('');
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        college: college.trim(),
        degree,
        department: department.trim(),
        academicYear,
        graduationYear,
        careerInterests: parseCommaSeparatedList(interestsText),
        preferredJobRoles: parseCommaSeparatedList(preferredRolesText),
        targetCareerRole:
          targetCareerRole.trim() || parseCommaSeparatedList(preferredRolesText)[0] || '',
        careerAmbitions: careerAmbitions.trim(),
        existingSkills: skills,
        experienceLevel,
        preferredIndustries: parseCommaSeparatedList(industriesText),
        learningPreferences: parseCommaSeparatedList(learningPrefsText),
        availableStudyHoursPerWeek: Math.max(1, Number(studyHours) || 8),
        preferredLearningResources: parseCommaSeparatedList(resourcesText),
        existingCertifications: parseCommaSeparatedList(certificationsText),
        previousProjects: parseCommaSeparatedList(projectsText),
        onboardingCompleted: true,
      };
      const res = await api.upsertProfile(payload);
      setProfile(res.profile);
      await refreshProfile();
      pushToast({
        type: 'success',
        title: 'Profile saved!',
        description: 'Your CareerPilot AI workspace is now personalized.',
      });
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Try again';
      setSaveError(msg);
      pushToast({
        type: 'error',
        title: 'Could not save onboarding profile',
        description: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6">
        <Badge variant="violet" className="mb-2">
          Student Onboarding ({step} of 3)
        </Badge>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Calibrate your CareerPilot OS
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Supports Engineering, Arts, Science, Commerce, Management, and Postgraduate students.
        </p>
        <Progress
          value={(step / 3) * 100}
          label={`Onboarding step ${step} of 3`}
          className="mt-4"
        />
      </div>

      <Card className="p-6 sm:p-8">
        {saveError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <div>
              <div className="font-semibold text-rose-100">Could not save onboarding profile</div>
              <div className="mt-0.5">{saveError}</div>
            </div>
          </div>
        )}

        {step === 1 && (
          <OnboardingAcademicStep
            name={name}
            setName={setName}
            email={email}
            setEmail={setEmail}
            college={college}
            setCollege={setCollege}
            degree={degree}
            setDegree={setDegree}
            department={department}
            setDepartment={setDepartment}
            academicYear={academicYear}
            setAcademicYear={setAcademicYear}
            graduationYear={graduationYear}
            setGraduationYear={setGraduationYear}
          />
        )}

        {step === 2 && (
          <OnboardingCareerStep
            targetCareerRole={targetCareerRole}
            setTargetCareerRole={setTargetCareerRole}
            experienceLevel={experienceLevel}
            setExperienceLevel={setExperienceLevel}
            interestsText={interestsText}
            setInterestsText={setInterestsText}
            preferredRolesText={preferredRolesText}
            setPreferredRolesText={setPreferredRolesText}
            industriesText={industriesText}
            setIndustriesText={setIndustriesText}
            careerAmbitions={careerAmbitions}
            setCareerAmbitions={setCareerAmbitions}
            skills={skills}
            newSkillName={newSkillName}
            setNewSkillName={setNewSkillName}
            newSkillLevel={newSkillLevel}
            setNewSkillLevel={setNewSkillLevel}
            onAddSkill={addSkill}
            onRemoveSkill={(idx) => setSkills((prev) => prev.filter((_, i) => i !== idx))}
          />
        )}

        {step === 3 && (
          <OnboardingLearningStep
            studyHours={studyHours}
            setStudyHours={setStudyHours}
            learningPrefsText={learningPrefsText}
            setLearningPrefsText={setLearningPrefsText}
            resourcesText={resourcesText}
            setResourcesText={setResourcesText}
            certificationsText={certificationsText}
            setCertificationsText={setCertificationsText}
            projectsText={projectsText}
            setProjectsText={setProjectsText}
          />
        )}

        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
          {step > 1 ? (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)}>
              Continue
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" loading={saving} onClick={handleSubmit}>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Save & Launch Dashboard
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
