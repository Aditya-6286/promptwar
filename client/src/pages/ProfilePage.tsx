import * as React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Save } from 'lucide-react';
import type { StudentProfile } from '@careerpilot/shared';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/StateViews';

function splitList(v: string): string[] {
  return v
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProfilePage() {
  const { user, profile, setProfile } = useAuth();
  const { pushToast } = useToast();
  const [saving, setSaving] = React.useState(false);

  const [name, setName] = React.useState(profile?.name || user?.displayName || '');
  const [email, setEmail] = React.useState(profile?.email || user?.email || '');
  const [college, setCollege] = React.useState(profile?.college || '');
  const [degree, setDegree] = React.useState(profile?.degree || 'B.Tech / B.E.');
  const [department, setDepartment] = React.useState(profile?.department || '');
  const [academicYear, setAcademicYear] = React.useState(profile?.academicYear || '3rd Year');
  const [graduationYear, setGraduationYear] = React.useState(profile?.graduationYear || '2027');
  const [targetCareerRole, setTargetCareerRole] = React.useState(profile?.targetCareerRole || '');
  const [careerAmbitions, setCareerAmbitions] = React.useState(profile?.careerAmbitions || '');
  const [interests, setInterests] = React.useState(profile?.careerInterests.join(', ') || '');
  const [industries, setIndustries] = React.useState(profile?.preferredIndustries.join(', ') || '');
  const [certifications, setCertifications] = React.useState(
    profile?.existingCertifications.join(', ') || '',
  );
  const [previousProjects, setPreviousProjects] = React.useState(
    profile?.previousProjects.join(', ') || '',
  );
  const [studyHours, setStudyHours] = React.useState(
    String(profile?.availableStudyHoursPerWeek || 10),
  );
  const [experienceLevel, setExperienceLevel] = React.useState<StudentProfile['experienceLevel']>(
    profile?.experienceLevel || 'some_projects',
  );

  React.useEffect(() => {
    if (!profile) return;
    setName(profile.name);
    setEmail(profile.email);
    setCollege(profile.college);
    setDegree(profile.degree);
    setDepartment(profile.department);
    setAcademicYear(profile.academicYear);
    setGraduationYear(profile.graduationYear);
    setTargetCareerRole(profile.targetCareerRole);
    setCareerAmbitions(profile.careerAmbitions);
    setInterests(profile.careerInterests.join(', '));
    setIndustries(profile.preferredIndustries.join(', '));
    setCertifications(profile.existingCertifications.join(', '));
    setPreviousProjects(profile.previousProjects.join(', '));
    setStudyHours(String(profile.availableStudyHoursPerWeek));
    setExperienceLevel(profile.experienceLevel);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.upsertProfile({
        name: name.trim(),
        email: email.trim(),
        college: college.trim() || 'University',
        degree,
        department: department.trim() || 'General Studies',
        academicYear,
        graduationYear,
        careerInterests: splitList(interests),
        preferredJobRoles: profile?.preferredJobRoles || (targetCareerRole ? [targetCareerRole] : []),
        targetCareerRole: targetCareerRole.trim(),
        careerAmbitions: careerAmbitions.trim(),
        existingSkills: profile?.existingSkills || [],
        experienceLevel,
        preferredIndustries: splitList(industries),
        learningPreferences: profile?.learningPreferences || ['Hands-on Projects'],
        availableStudyHoursPerWeek: Math.max(1, Number(studyHours) || 10),
        preferredLearningResources: profile?.preferredLearningResources || ['Official Docs'],
        existingCertifications: splitList(certifications),
        previousProjects: splitList(previousProjects),
        onboardingCompleted: true,
      });
      setProfile(res.profile);
      pushToast({ type: 'success', title: 'Professional profile updated' });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Profile update failed',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Professional Profile"
        subtitle="Keep your academic background, ambitions, and track record up to date for all AI agents."
      />

      {!profile?.onboardingCompleted && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-100 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Your profile has not been saved yet. Complete this form or launch the 3-step onboarding wizard to personalize all six AI agents.
            </span>
          </div>
          <Link to="/onboarding" className="shrink-0 font-semibold text-amber-300 hover:underline">
            Open Onboarding Wizard →
          </Link>
        </div>
      )}

      <Card>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-name">Full Name</Label>
              <Input id="prof-name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="prof-email">Email</Label>
              <Input
                id="prof-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-college">College / University</Label>
              <Input
                id="prof-college"
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-dept">Department / Major</Label>
              <Input
                id="prof-dept"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-degree">Degree</Label>
              <Input id="prof-degree" required value={degree} onChange={(e) => setDegree(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="prof-year">Academic Year</Label>
                <Input
                  id="prof-year"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="prof-grad">Graduation</Label>
                <Input
                  id="prof-grad"
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="prof-target">Target Career Role</Label>
              <Input
                id="prof-target"
                value={targetCareerRole}
                onChange={(e) => setTargetCareerRole(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-exp">Experience Level</Label>
              <Select
                id="prof-exp"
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
            <div>
              <Label htmlFor="prof-hours">Weekly Study Hours</Label>
              <Input
                id="prof-hours"
                type="number"
                min={1}
                max={80}
                value={studyHours}
                onChange={(e) => setStudyHours(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-interests">Career Interests (comma-separated)</Label>
              <Input
                id="prof-interests"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-industries">Preferred Industries (comma-separated)</Label>
              <Input
                id="prof-industries"
                value={industries}
                onChange={(e) => setIndustries(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="prof-ambitions">Career Ambitions</Label>
            <Textarea
              id="prof-ambitions"
              value={careerAmbitions}
              onChange={(e) => setCareerAmbitions(e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prof-certs">Certifications (comma-separated)</Label>
              <Input
                id="prof-certs"
                value={certifications}
                onChange={(e) => setCertifications(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="prof-projects">Previous Projects (comma-separated)</Label>
              <Input
                id="prof-projects"
                value={previousProjects}
                onChange={(e) => setPreviousProjects(e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
