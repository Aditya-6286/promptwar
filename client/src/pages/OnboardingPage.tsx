import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { ProficiencyLevel, SkillEntry, StudentProfile } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';

const DEGREE_OPTIONS = [
  'B.Tech / B.E.',
  'B.Sc.',
  'B.A.',
  'B.Com.',
  'BBA / BMS',
  'B.Des.',
  'M.Tech / M.E.',
  'M.Sc.',
  'M.A.',
  'MBA / PGDM',
  'Ph.D.',
  'Other',
];

function splitCommaList(val: string): string[] {
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function OnboardingPage() {
  const { user, profile, setProfile, refreshProfile } = useAuth();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = React.useState(1);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState('');

  // Step 1: Personal & Academic
  const [name, setName] = React.useState(profile?.name || user?.displayName || '');
  const [email, setEmail] = React.useState(profile?.email || user?.email || '');
  const [college, setCollege] = React.useState(profile?.college || '');
  const [degree, setDegree] = React.useState(profile?.degree || 'B.Tech / B.E.');
  const [department, setDepartment] = React.useState(profile?.department || '');
  const [academicYear, setAcademicYear] = React.useState(profile?.academicYear || '3rd Year');
  const [graduationYear, setGraduationYear] = React.useState(profile?.graduationYear || '2027');

  // Step 2: Career & Skills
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

  // Step 3: Learning Information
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

  const removeSkill = (idx: number) => {
    setSkills((prev) => prev.filter((_, i) => i !== idx));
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
        careerInterests: splitCommaList(interestsText),
        preferredJobRoles: splitCommaList(preferredRolesText),
        targetCareerRole:
          targetCareerRole.trim() || splitCommaList(preferredRolesText)[0] || '',
        careerAmbitions: careerAmbitions.trim(),
        existingSkills: skills,
        experienceLevel,
        preferredIndustries: splitCommaList(industriesText),
        learningPreferences: splitCommaList(learningPrefsText),
        availableStudyHoursPerWeek: Math.max(1, Number(studyHours) || 8),
        preferredLearningResources: splitCommaList(resourcesText),
        existingCertifications: splitCommaList(certificationsText),
        previousProjects: splitCommaList(projectsText),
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
    <div className="mx-auto max-w-3xl px-4 py-10">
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
        <Progress value={(step / 3) * 100} className="mt-4" />
      </div>

      <Card className="p-6 sm:p-8">
        {saveError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <div className="font-semibold text-rose-100">Could not save onboarding profile</div>
              <div className="mt-0.5">{saveError}</div>
            </div>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-white">1. Personal & Academic Profile</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ob-name">Full Name *</Label>
                <Input id="ob-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="ob-email">Email *</Label>
                <Input id="ob-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="ob-college">College / University *</Label>
              <Input
                id="ob-college"
                placeholder="e.g., Delhi University / NIT Surathkal / St. Xavier's"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ob-degree">Degree *</Label>
                <Select id="ob-degree" value={degree} onChange={(e) => setDegree(e.target.value)}>
                  {DEGREE_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ob-dept">Department / Major *</Label>
                <Input
                  id="ob-dept"
                  placeholder="e.g., Computer Science, Economics, Psychology, Finance"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ob-year">Academic Year</Label>
                <Select id="ob-year" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
                  {['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Fresh Graduate'].map(
                    (y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ),
                  )}
                </Select>
              </div>
              <div>
                <Label htmlFor="ob-grad">Expected Graduation Year</Label>
                <Input
                  id="ob-grad"
                  placeholder="2027"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-white">2. Career Direction & Existing Skills</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ob-target">Primary Target Career Role</Label>
                <Input
                  id="ob-target"
                  placeholder="e.g., AI/ML Engineer, Product Manager, Financial Analyst"
                  value={targetCareerRole}
                  onChange={(e) => setTargetCareerRole(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ob-exp">Current Experience Level</Label>
                <Select
                  id="ob-exp"
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(e.target.value as StudentProfile['experienceLevel'])
                  }
                >
                  <option value="student_no_exp">Exploring / Coursework Only</option>
                  <option value="some_projects">Academic or Personal Projects</option>
                  <option value="internship_exp">Prior Internship Experience</option>
                  <option value="fresh_graduate">Fresh Graduate</option>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="ob-interests">Career Interests (comma-separated)</Label>
              <Input
                id="ob-interests"
                placeholder="e.g., Machine Learning, Product Strategy, Public Policy, UX Research"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ob-roles">Preferred Job Roles (comma-separated)</Label>
                <Input
                  id="ob-roles"
                  placeholder="e.g., Data Analyst, Business Analyst"
                  value={preferredRolesText}
                  onChange={(e) => setPreferredRolesText(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ob-industries">Preferred Industries (comma-separated)</Label>
                <Input
                  id="ob-industries"
                  placeholder="e.g., FinTech, SaaS, EdTech, Consulting"
                  value={industriesText}
                  onChange={(e) => setIndustriesText(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ob-ambitions">Career Ambitions</Label>
              <Textarea
                id="ob-ambitions"
                placeholder="What kind of work, impact, or role are you aiming for over the next 1–3 years?"
                value={careerAmbitions}
                onChange={(e) => setCareerAmbitions(e.target.value)}
              />
            </div>

            <div>
              <Label>Existing Skills & Self-Assessed Proficiency</Label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <Input
                  aria-label="New skill name"
                  placeholder="Add a skill (e.g., Python, Excel, Figma, Financial Modeling)"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                />
                <Select
                  aria-label="New skill proficiency"
                  className="sm:w-44"
                  value={newSkillLevel}
                  onChange={(e) => setNewSkillLevel(e.target.value as ProficiencyLevel)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                  <option value="expert">Expert</option>
                </Select>
                <Button type="button" variant="secondary" onClick={addSkill}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {skills.map((s, idx) => (
                  <span
                    key={s.name}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-200"
                  >
                    <span>
                      {s.name} · <strong className="text-violet-300">{s.level}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSkill(idx)}
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      aria-label={`Remove ${s.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-white">3. Learning Preferences & Track Record</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ob-hours">Available Study Hours / Week</Label>
                <Input
                  id="ob-hours"
                  type="number"
                  min={1}
                  max={80}
                  value={studyHours}
                  onChange={(e) => setStudyHours(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="ob-lprefs">Learning Preferences (comma-separated)</Label>
                <Input
                  id="ob-lprefs"
                  placeholder="Hands-on Projects, Reading Docs, Video Lectures"
                  value={learningPrefsText}
                  onChange={(e) => setLearningPrefsText(e.target.value)}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ob-resources">Preferred Learning Resources</Label>
              <Input
                id="ob-resources"
                placeholder="Official Docs, Coursera, Kaggle, Books, Case Studies"
                value={resourcesText}
                onChange={(e) => setResourcesText(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="ob-certs">Existing Certifications (comma-separated, optional)</Label>
              <Input
                id="ob-certs"
                placeholder="e.g., Google Data Analytics, AWS Cloud Practitioner"
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="ob-projects">Previous Projects or Experience (comma-separated, optional)</Label>
              <Textarea
                id="ob-projects"
                placeholder="e.g., Campus Placement Portal, Market Research Report on EV Adoption"
                value={projectsText}
                onChange={(e) => setProjectsText(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
          {step > 1 ? (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)}>
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button type="button" loading={saving} onClick={handleSubmit}>
              <CheckCircle2 className="h-4 w-4" />
              Save & Launch Dashboard
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
