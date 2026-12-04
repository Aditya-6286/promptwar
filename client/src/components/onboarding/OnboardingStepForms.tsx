import { Plus, Trash2 } from 'lucide-react';
import type { ProficiencyLevel, SkillEntry, StudentProfile } from '@careerpilot/shared';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';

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

const ACADEMIC_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
  'Fresh Graduate',
];

export interface OnboardingAcademicStepProps {
  name: string;
  setName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  college: string;
  setCollege: (v: string) => void;
  degree: string;
  setDegree: (v: string) => void;
  department: string;
  setDepartment: (v: string) => void;
  academicYear: string;
  setAcademicYear: (v: string) => void;
  graduationYear: string;
  setGraduationYear: (v: string) => void;
}

export function OnboardingAcademicStep(props: OnboardingAcademicStepProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">1. Personal & Academic Profile</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ob-name">Full Name *</Label>
          <Input id="ob-name" value={props.name} onChange={(e) => props.setName(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="ob-email">Email *</Label>
          <Input
            id="ob-email"
            type="email"
            value={props.email}
            onChange={(e) => props.setEmail(e.target.value)}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="ob-college">College / University *</Label>
        <Input
          id="ob-college"
          placeholder="e.g., Delhi University / NIT Surathkal / St. Xavier's"
          value={props.college}
          onChange={(e) => props.setCollege(e.target.value)}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ob-degree">Degree *</Label>
          <Select id="ob-degree" value={props.degree} onChange={(e) => props.setDegree(e.target.value)}>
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
            value={props.department}
            onChange={(e) => props.setDepartment(e.target.value)}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ob-year">Academic Year</Label>
          <Select
            id="ob-year"
            value={props.academicYear}
            onChange={(e) => props.setAcademicYear(e.target.value)}
          >
            {ACADEMIC_YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="ob-grad">Expected Graduation Year</Label>
          <Input
            id="ob-grad"
            placeholder="2027"
            value={props.graduationYear}
            onChange={(e) => props.setGraduationYear(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

export interface OnboardingCareerStepProps {
  targetCareerRole: string;
  setTargetCareerRole: (v: string) => void;
  experienceLevel: StudentProfile['experienceLevel'];
  setExperienceLevel: (v: StudentProfile['experienceLevel']) => void;
  interestsText: string;
  setInterestsText: (v: string) => void;
  preferredRolesText: string;
  setPreferredRolesText: (v: string) => void;
  industriesText: string;
  setIndustriesText: (v: string) => void;
  careerAmbitions: string;
  setCareerAmbitions: (v: string) => void;
  skills: SkillEntry[];
  newSkillName: string;
  setNewSkillName: (v: string) => void;
  newSkillLevel: ProficiencyLevel;
  setNewSkillLevel: (v: ProficiencyLevel) => void;
  onAddSkill: () => void;
  onRemoveSkill: (idx: number) => void;
}

export function OnboardingCareerStep(props: OnboardingCareerStepProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">2. Career Direction & Existing Skills</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ob-target">Primary Target Career Role</Label>
          <Input
            id="ob-target"
            placeholder="e.g., AI/ML Engineer, Product Manager, Financial Analyst"
            value={props.targetCareerRole}
            onChange={(e) => props.setTargetCareerRole(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="ob-exp">Current Experience Level</Label>
          <Select
            id="ob-exp"
            value={props.experienceLevel}
            onChange={(e) =>
              props.setExperienceLevel(e.target.value as StudentProfile['experienceLevel'])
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
          value={props.interestsText}
          onChange={(e) => props.setInterestsText(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="ob-roles">Preferred Job Roles (comma-separated)</Label>
          <Input
            id="ob-roles"
            placeholder="e.g., Data Analyst, Business Analyst"
            value={props.preferredRolesText}
            onChange={(e) => props.setPreferredRolesText(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="ob-industries">Preferred Industries (comma-separated)</Label>
          <Input
            id="ob-industries"
            placeholder="e.g., FinTech, SaaS, EdTech, Consulting"
            value={props.industriesText}
            onChange={(e) => props.setIndustriesText(e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="ob-ambitions">Career Ambitions</Label>
        <Textarea
          id="ob-ambitions"
          placeholder="What kind of work, impact, or role are you aiming for over the next 1–3 years?"
          value={props.careerAmbitions}
          onChange={(e) => props.setCareerAmbitions(e.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="ob-skill-name">Existing Skills & Self-Assessed Proficiency</Label>
        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <Input
            id="ob-skill-name"
            placeholder="Add a skill (e.g., Python, Excel, Figma, Financial Modeling)"
            value={props.newSkillName}
            onChange={(e) => props.setNewSkillName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                props.onAddSkill();
              }
            }}
          />
          <Select
            aria-label="New skill proficiency"
            className="sm:w-44"
            value={props.newSkillLevel}
            onChange={(e) => props.setNewSkillLevel(e.target.value as ProficiencyLevel)}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="expert">Expert</option>
          </Select>
          <Button type="button" variant="secondary" onClick={props.onAddSkill}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {props.skills.map((s, idx) => (
            <span
              key={s.name}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-200"
            >
              <span>
                {s.name} · <strong className="text-violet-300">{s.level}</strong>
              </span>
              <button
                type="button"
                onClick={() => props.onRemoveSkill(idx)}
                className="rounded text-slate-400 hover:text-rose-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 cursor-pointer"
                aria-label={`Remove ${s.name}`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export interface OnboardingLearningStepProps {
  studyHours: string;
  setStudyHours: (v: string) => void;
  learningPrefsText: string;
  setLearningPrefsText: (v: string) => void;
  resourcesText: string;
  setResourcesText: (v: string) => void;
  certificationsText: string;
  setCertificationsText: (v: string) => void;
  projectsText: string;
  setProjectsText: (v: string) => void;
}

export function OnboardingLearningStep(props: OnboardingLearningStepProps) {
  return (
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
            value={props.studyHours}
            onChange={(e) => props.setStudyHours(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="ob-lprefs">Learning Preferences (comma-separated)</Label>
          <Input
            id="ob-lprefs"
            placeholder="Hands-on Projects, Reading Docs, Video Lectures"
            value={props.learningPrefsText}
            onChange={(e) => props.setLearningPrefsText(e.target.value)}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="ob-resources">Preferred Learning Resources</Label>
        <Input
          id="ob-resources"
          placeholder="Official Docs, Coursera, Kaggle, Books, Case Studies"
          value={props.resourcesText}
          onChange={(e) => props.setResourcesText(e.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="ob-certs">Existing Certifications (comma-separated, optional)</Label>
        <Input
          id="ob-certs"
          placeholder="e.g., Google Data Analytics, AWS Cloud Practitioner"
          value={props.certificationsText}
          onChange={(e) => props.setCertificationsText(e.target.value)}
        />
      </div>

      <div>
        <Label htmlFor="ob-projects">Previous Projects or Experience (comma-separated, optional)</Label>
        <Textarea
          id="ob-projects"
          placeholder="e.g., Campus Placement Portal, Market Research Report on EV Adoption"
          value={props.projectsText}
          onChange={(e) => props.setProjectsText(e.target.value)}
        />
      </div>
    </div>
  );
}
