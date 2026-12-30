import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { Alert, Box, Button, CircularProgress, Paper, Tab, Tabs, Typography } from '@mui/material';

import RefreshIcon from '@mui/icons-material/Refresh';

import PageHeader from '@/components/PageHeader';
import FormDialog from '@/components/FormDialog';
import ConfirmDialog from '@/components/ConfirmDialog';

import FormTextField from '@/components/form/FormTextField';
import FormDateField from '@/components/form/FormDateField';
import FormSelect from '@/components/form/FormSelect';

import { studentsApi } from '@/api/students';
import { coursesApi } from '@/api/courses';

import { useRequest } from '@/hooks/useRequest';
import { useAuth } from '@/hooks/useAuth';
import { useNotify } from '@/hooks/useNotify';

import { GENDER_LIST } from '@/constants/genders';
import { CATEGORY_LIST } from '@/constants/categories';
import { PERMISSIONS } from '@/constants/permissions';

import StudentProfileHeader from './components/StudentProfileHeader';
import StudentResultsTab from './components/StudentResultsTab';
import StudentDocumentsTab from './components/StudentDocumentsTab';
import StudentClearanceTab from './components/StudentClearanceTab';
import StudentTCTab from './components/StudentTCTab';

const MAX_PHOTO_SIZE = 2 * 1024 * 1024;

const ALLOWED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const genderOptions = GENDER_LIST.map((value) => ({
  value,
  label: value,
}));

const categoryOptions = CATEGORY_LIST.map((value) => ({
  value,
  label: value,
}));

const validatePersonName = (value) => {
  const trimmed = String(value ?? '').trim();

  if (!trimmed) return 'Name is required';

  return /^[\p{L}\p{M}\s.'’-]+$/u.test(trimmed) || 'Enter a valid name';
};

const validateMobile = (value) => {
  const trimmed = String(value ?? '').trim();

  return /^[6-9]\d{9}$/.test(trimmed) || 'Enter a valid 10-digit Indian mobile number';
};

const validateAdmissionDate = (value, formValues) => {
  if (!value || !formValues.dob) return true;

  return value >= formValues.dob || 'Admission date cannot be before date of birth';
};

const sectionHeadingSx = {
  gridColumn: '1 / -1',
  fontSize: 13,
  fontWeight: 700,
  color: 'text.primary',
  letterSpacing: '0.01em',
  mt: 1,
  mb: 0.25,
};

const StudentProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { selectedInstitute, can, isSuperAdmin } = useAuth();
  const notify = useNotify();

  const canReadStudent = can(PERMISSIONS.STUDENT_READ);
  const canWriteStudent = can(PERMISSIONS.STUDENT_WRITE);
  const canStartTC = can(PERMISSIONS.TC_APPLY) && !isSuperAdmin;

  const canIssueHandover = can(PERMISSIONS.HANDOVER_ISSUE) && !isSuperAdmin;

  const visibleTabs = [
    ...(can(PERMISSIONS.STUDENT_READ) && can(PERMISSIONS.INWARD_READ) ? ['Results'] : []),
    ...(can(PERMISSIONS.HANDOVER_VIEW) ? ['Documents'] : []),
    ...(can(PERMISSIONS.CLEARANCE_VIEW) || can(PERMISSIONS.TC_APPLY) ? ['Clearance'] : []),
    ...(can(PERMISSIONS.TC_READ) || can(PERMISSIONS.TC_APPLY) ? ['TC'] : []),
  ];

  const [activeTab, setActiveTab] = useState(0);
  const safeActiveTab = activeTab < visibleTabs.length ? activeTab : 0;
  const activeTabLabel = visibleTabs[safeActiveTab] ?? '';
  const [student, setStudent] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState(null);

  const { run: getStudent, loading, error } = useRequest(studentsApi.getById);

  const { run: updateStudent, loading: updateLoading } = useRequest(studentsApi.update);

  const { run: deleteStudent, loading: deleteLoading } = useRequest(studentsApi.remove);

  const { run: uploadPhoto, loading: photoUploading } = useRequest(studentsApi.uploadPhoto);

  const instituteId = student?.instituteId?._id || student?.instituteId || selectedInstitute?.id;

  const loadStudent = async () => {
    const data = await getStudent(id);
    setStudent(data);
    return data;
  };

  useEffect(() => {
    let isActive = true;

    getStudent(id)
      .then((data) => {
        if (isActive) {
          setStudent(data);
        }
      })
      .catch(() => {
        if (isActive) {
          setStudent(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, [id, getStudent]);

  useEffect(() => {
    let isActive = true;

    const loadCourses = async () => {
      if (!instituteId) {
        setCourses([]);
        return;
      }

      setCoursesLoading(true);
      setCoursesError(null);

      try {
        const result = await coursesApi.list(
          {
            page: 1,
            limit: 100,
            sort: 'name',
          },
          instituteId,
        );

        if (isActive) {
          setCourses(Array.isArray(result?.rows) ? result.rows : []);
        }
      } catch (loadError) {
        if (isActive) {
          setCourses([]);
          setCoursesError(loadError);
        }
      } finally {
        if (isActive) {
          setCoursesLoading(false);
        }
      }
    };

    loadCourses();

    return () => {
      isActive = false;
    };
  }, [instituteId]);

  const courseOptions = courses.map((course) => ({
    value: course._id,
    label: `${course.name} (${course.shortCode || '—'})`,
  }));

  const handleEdit = async (values) => {
    if (!canWriteStudent) {
      notify.error('You do not have permission to edit students');
      return;
    }

    if (!instituteId) {
      notify.error('Student institute information is unavailable');
      return;
    }

    const payload = {
      scholarNo: values.scholarNo,
      enrollmentNo: values.enrollmentNo,
      rollNo: values.rollNo,
      name: values.name,
      fatherName: values.fatherName,
      motherName: values.motherName,
      dob: values.dob,
      gender: values.gender,
      category: values.category,
      admissionDate: values.admissionDate,
      mobile: values.mobile,
      religion: values.religion,
      address: values.address,
      previousSchool: values.previousSchool,
      courseId: values.courseId,
      branch: values.branch,
      batch: values.batch,
    };

    try {
      await updateStudent(id, payload, instituteId);
      await loadStudent();

      setEditOpen(false);
      notify.success('Student details updated successfully');
    } catch (updateError) {
      notify.error(updateError?.message || 'Unable to update student details');
    }
  };

  const handleDelete = async () => {
    if (!canWriteStudent) {
      notify.error('You do not have permission to delete students');
      return;
    }

    if (!instituteId) {
      notify.error('Student institute information is unavailable');
      return;
    }

    try {
      await deleteStudent(id, instituteId);

      setDeleteOpen(false);
      notify.success('Student deleted successfully');
      navigate('/students');
    } catch (deleteError) {
      notify.error(deleteError?.message || 'Unable to delete student');
    }
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];

    event.target.value = '';

    if (!file) return;

    if (!canWriteStudent) {
      notify.error('You do not have permission to upload student photos');
      return;
    }

    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      notify.error('Only JPG, PNG and WEBP images are allowed');
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      notify.error('Photo size must be 2 MB or smaller');
      return;
    }

    if (!instituteId) {
      notify.error('Student institute information is unavailable');
      return;
    }

    try {
      await uploadPhoto(student._id, file, instituteId);
      await loadStudent();

      notify.success('Student photo uploaded successfully');
    } catch (uploadError) {
      notify.error(uploadError?.message || 'Unable to upload student photo');
    }
  };

  const handleTabChange = (_event, newValue) => {
    setActiveTab(newValue);
  };

  const handleMobileInput = (event) => {
    event.target.value = event.target.value.replace(/\D/g, '').slice(0, 10);
  };

  const editDefaults = {
    scholarNo: student?.scholarNo ?? '',
    enrollmentNo: student?.enrollmentNo ?? '',
    rollNo: student?.rollNo ?? '',
    name: student?.name ?? '',
    fatherName: student?.fatherName ?? '',
    motherName: student?.motherName ?? '',
    dob: student?.dob ? String(student.dob).slice(0, 10) : null,
    gender: student?.gender ?? '',
    category: student?.category ?? '',
    admissionDate: student?.admissionDate ? String(student.admissionDate).slice(0, 10) : null,
    mobile: student?.mobile ?? '',
    religion: student?.religion ?? '',
    address: student?.address ?? '',
    previousSchool: student?.previousSchool ?? '',
    courseId: String(student?.courseId?._id ?? student?.courseId ?? ''),
    branch: student?.branch ?? '',
    batch: student?.batch ?? '',
  };

  if (!canReadStudent) {
    return (
      <Box sx={{ minWidth: 0 }}>
        <PageHeader
          title="Student Profile"
          subtitle="View and manage student information"
          backTo="/students"
        />

        <Alert
          severity="error"
          sx={{
            mt: 3,
            borderRadius: 2.5,
            alignItems: 'center',
          }}
        >
          You do not have permission to view student profiles.
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ minWidth: 0, pb: 3 }}>
      <PageHeader
        title="Student Profile"
        subtitle="View and manage student information"
        backTo="/students"
      />

      {/* Loading state */}
      {loading && (
        <Paper
          variant="outlined"
          sx={{
            mt: 3,
            minHeight: 300,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            borderRadius: 3,
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <CircularProgress size={32} />

          <Box sx={{ textAlign: 'center' }}>
            <Typography
              sx={{
                fontSize: 15,
                fontWeight: 600,
                color: 'text.primary',
              }}
            >
              Loading student profile
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Please wait while we fetch the student details.
            </Typography>
          </Box>
        </Paper>
      )}

      {/* Error state */}
      {!loading && error && (
        <Alert
          severity="error"
          sx={{
            mt: 3,
            borderRadius: 2.5,
            alignItems: 'center',
            '& .MuiAlert-message': {
              flex: 1,
            },
          }}
          action={
            <Button
              color="inherit"
              size="small"
              startIcon={<RefreshIcon />}
              onClick={() => loadStudent().catch(() => setStudent(null))}
              sx={{
                borderRadius: 5,
                fontWeight: 600,
                textTransform: 'none',
              }}
            >
              Retry
            </Button>
          }
        >
          {error.message || 'Unable to load student profile'}
        </Alert>
      )}

      {!loading && !error && student && (
        <>
          {/* Student profile overview */}
          <Box
            sx={{
              mt: 3,
              minWidth: 0,
              '& > *': {
                minWidth: 0,
              },
            }}
          >
            <StudentProfileHeader
              student={student}
              courses={courses}
              canWrite={canWriteStudent && Boolean(instituteId)}
              canStartTC={canStartTC && Boolean(instituteId)}
              photoUploading={photoUploading}
              onPhotoChange={handlePhotoChange}
              onEdit={() => setEditOpen(true)}
              onStartTC={
                canStartTC
                  ? () => navigate(`/tc/applications/new?studentId=${student._id}`)
                  : undefined
              }
              onDelete={() => setDeleteOpen(true)}
            />
          </Box>

          {/* Profile sections */}
          {visibleTabs.length > 0 && (
            <Paper
              variant="outlined"
              sx={{
                mt: 3,
                borderRadius: 3,
                overflow: 'hidden',
                minWidth: 0,
                borderColor: 'divider',
                bgcolor: 'background.paper',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.025)',
              }}
            >
              {/* Tab navigation */}
              <Box
                sx={{
                  px: { xs: 1, sm: 2, md: 2.5 },
                  borderBottom: 1,
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                }}
              >
                <Tabs
                  value={safeActiveTab}
                  onChange={handleTabChange}
                  variant="scrollable"
                  scrollButtons="auto"
                  allowScrollButtonsMobile
                  aria-label="Student profile sections"
                  sx={{
                    minHeight: 58,

                    '& .MuiTab-root': {
                      minHeight: 58,
                      minWidth: { xs: 88, sm: 112 },
                      px: { xs: 1.5, sm: 2.5 },
                      py: 1.5,
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'text.secondary',
                      textTransform: 'none',
                      transition: 'color 150ms ease',
                    },

                    '& .MuiTab-root:hover': {
                      color: 'primary.main',
                    },

                    '& .MuiTab-root.Mui-selected': {
                      color: 'primary.main',
                      fontWeight: 700,
                    },

                    '& .MuiTabs-indicator': {
                      height: 3,
                      borderRadius: '4px 4px 0 0',
                      bgcolor: 'primary.main',
                    },

                    '& .MuiTabs-scrollButtons': {
                      color: 'text.secondary',
                      width: 30,
                    },

                    '& .MuiTabs-scrollButtons.Mui-disabled': {
                      opacity: 0.25,
                    },
                  }}
                >
                  {visibleTabs.map((tab, index) => (
                    <Tab
                      key={tab}
                      label={tab}
                      id={`student-profile-tab-${tab.toLowerCase()}`}
                      aria-controls={`student-profile-panel-${tab.toLowerCase()}`}
                      tabIndex={safeActiveTab === index ? 0 : -1}
                    />
                  ))}
                </Tabs>
              </Box>

              {/* Tab content */}
              <Box
                role="tabpanel"
                id={`student-profile-panel-${activeTabLabel.toLowerCase()}`}
                aria-labelledby={`student-profile-tab-${activeTabLabel.toLowerCase()}`}
                sx={{
                  p: {
                    xs: 2,
                    sm: 2.5,
                    md: 3,
                  },
                  minWidth: 0,
                  bgcolor: 'background.paper',
                  minHeight: 260,
                }}
              >
                {activeTabLabel === 'Results' && (
                  <StudentResultsTab studentId={id} instituteId={instituteId} />
                )}

                {activeTabLabel === 'Documents' && (
                  <StudentDocumentsTab
                    studentId={student._id}
                    student={student}
                    instituteId={instituteId}
                    canIssueHandover={canIssueHandover}
                    onHandoverCompleted={() => loadStudent().catch(() => {})}
                  />
                )}

                {activeTabLabel === 'Clearance' && (
                  <StudentClearanceTab studentId={id} instituteId={instituteId} />
                )}

                {activeTabLabel === 'TC' && (
                  <StudentTCTab studentId={id} instituteId={instituteId} />
                )}
              </Box>
            </Paper>
          )}

          {/* Edit student dialog */}
          {canWriteStudent && (
            <>
              <FormDialog
                open={editOpen}
                onClose={() => setEditOpen(false)}
                title="Edit Student Details"
                defaultValues={editDefaults}
                onSubmit={handleEdit}
                loading={updateLoading}
                submitLabel="Update Student"
              >
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: {
                      xs: 'minmax(0, 1fr)',
                      sm: 'repeat(2, minmax(0, 1fr))',
                    },
                    gap: 2,
                    width: '100%',
                  }}
                >
                  <Typography sx={sectionHeadingSx}>Academic Information</Typography>

                  <FormTextField
                    name="scholarNo"
                    label="Scholar Number"
                    rules={{
                      required: 'Scholar number is required',
                    }}
                    fullWidth
                  />

                  <FormTextField name="enrollmentNo" label="Enrollment Number" fullWidth />

                  <FormTextField name="rollNo" label="Roll Number" fullWidth />

                  <FormSelect
                    name="courseId"
                    label="Course"
                    options={courseOptions}
                    rules={{
                      required: 'Please select a course',
                    }}
                    disabled={coursesLoading || Boolean(coursesError) || !courseOptions.length}
                    helperText={
                      coursesError
                        ? 'Unable to load courses'
                        : coursesLoading
                          ? 'Loading courses...'
                          : ''
                    }
                    fullWidth
                  />

                  <FormTextField name="branch" label="Branch" fullWidth />

                  <FormTextField name="batch" label="Batch" fullWidth />

                  <Typography sx={sectionHeadingSx}>Personal Information</Typography>

                  <FormTextField
                    name="name"
                    label="Student Name"
                    rules={{
                      required: 'Student name is required',
                      validate: validatePersonName,
                    }}
                    fullWidth
                  />

                  <FormTextField
                    name="fatherName"
                    label="Father's Name"
                    rules={{
                      required: "Father's name is required",
                      validate: validatePersonName,
                    }}
                    fullWidth
                  />

                  <FormTextField name="motherName" label="Mother's Name" fullWidth />

                  <FormDateField
                    name="dob"
                    label="Date of Birth"
                    rules={{
                      required: 'Date of birth is required',
                    }}
                    disableFuture
                    slotProps={{
                      textField: { fullWidth: true },
                    }}
                  />

                  <FormSelect
                    name="gender"
                    label="Gender"
                    options={genderOptions}
                    rules={{
                      required: 'Please select gender',
                    }}
                    fullWidth
                  />

                  <FormSelect
                    name="category"
                    label="Category"
                    options={categoryOptions}
                    rules={{
                      required: 'Please select category',
                    }}
                    fullWidth
                  />

                  <FormTextField name="religion" label="Religion" fullWidth />

                  <FormTextField
                    name="mobile"
                    label="Mobile Number"
                    type="tel"
                    onInput={handleMobileInput}
                    slotProps={{
                      htmlInput: {
                        maxLength: 10,
                        inputMode: 'numeric',
                        pattern: '[0-9]*',
                      },
                    }}
                    rules={{
                      required: 'Mobile number is required',
                      validate: validateMobile,
                    }}
                    fullWidth
                  />

                  <Typography sx={sectionHeadingSx}>Admission Information</Typography>

                  <FormDateField
                    name="admissionDate"
                    label="Admission Date"
                    rules={{
                      required: 'Admission date is required',
                      validate: validateAdmissionDate,
                      deps: ['dob'],
                    }}
                    disableFuture
                    slotProps={{
                      textField: { fullWidth: true },
                    }}
                  />

                  <FormTextField name="previousSchool" label="Previous School" fullWidth />

                  <Box
                    sx={{
                      gridColumn: '1 / -1',
                      height: 1,
                      bgcolor: 'divider',
                      my: 0.5,
                    }}
                  />

                  <Typography sx={sectionHeadingSx}>Contact Information</Typography>

                  <FormTextField
                    name="address"
                    label="Address"
                    multiline
                    rows={3}
                    rules={{
                      required: 'Address is required',
                      validate: (value) =>
                        String(value ?? '').trim().length >= 5 ||
                        'Address must be at least 5 characters',
                    }}
                    fullWidth
                    sx={{
                      gridColumn: '1 / -1',
                    }}
                  />
                </Box>
              </FormDialog>

              {/* Delete confirmation */}
              <ConfirmDialog
                open={deleteOpen}
                title="Delete Student?"
                message={`Are you sure you want to delete ${student.name}? This student will be moved to deleted records.`}
                confirmLabel="Delete Student"
                danger
                loading={deleteLoading}
                onConfirm={handleDelete}
                onClose={() => setDeleteOpen(false)}
              />
            </>
          )}
        </>
      )}

      {/* Student not found */}
      {!loading && !error && !student && (
        <Alert
          severity="warning"
          sx={{
            mt: 3,
            borderRadius: 2.5,
            alignItems: 'center',
          }}
        >
          Student not found.
        </Alert>
      )}
    </Box>
  );
};

export default StudentProfilePage;
