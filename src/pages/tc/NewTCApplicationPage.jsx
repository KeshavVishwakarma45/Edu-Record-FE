import { useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  FormGroup,
  MenuItem,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '@mui/material';

import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import NavigateNextOutlinedIcon from '@mui/icons-material/NavigateNextOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';

const departments = ['Sports', 'Library', 'Computer Dept', 'Account Dept'];

const documentOptions = [
  '10th marksheet',
  '12th marksheet',
  'Year I marksheet',
  'Year II marksheet',
  'Year III marksheet',
];

const initialStudent = {
  name: 'Aman Verma',
  initials: 'AV',
  father: 'Rajesh Verma',
  scholar: '1188',
  course: 'B.Com',
  duration: '2023–26',
};

const mockStudents = [
  initialStudent,
  {
    name: 'Priya Sharma',
    initials: 'PS',
    father: 'Mahesh Sharma',
    scholar: '1189',
    course: 'BBA',
    duration: '2023–26',
  },
  {
    name: 'Rahul Patel',
    initials: 'RP',
    father: 'Suresh Patel',
    scholar: '1190',
    course: 'BCA',
    duration: '2023–26',
  },
];

function SectionCard({ title, children }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Typography variant="h6" fontWeight={800} mb={1.8}>
          {title}
        </Typography>
        {children}
      </CardContent>
    </Card>
  );
}

function DeclarationRow({ label, value, onChange }) {
  return (
    <Box
      display="flex"
      justifyContent="space-between"
      alignItems="center"
      flexWrap="wrap"
      gap={1}
      py={0.6}
    >
      <Typography variant="body2" fontWeight={500}>
        {label}
      </Typography>

      <RadioGroup row value={value} onChange={(event) => onChange(event.target.value)}>
        <FormControlLabel value="yes" control={<Radio size="small" />} label="Yes" />
        <FormControlLabel value="no" control={<Radio size="small" />} label="No" />
      </RadioGroup>
    </Box>
  );
}

export default function NewTCApplicationPage() {
  const [student, setStudent] = useState(initialStudent);
  const [changeStudentOpen, setChangeStudentOpen] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  const [lastClass, setLastClass] = useState('B.Com Year III');
  const [reason, setReason] = useState('Course completed');

  const [documents, setDocuments] = useState([
    '10th marksheet',
    '12th marksheet',
    'Year I marksheet',
    'Year II marksheet',
  ]);

  const [declarations, setDeclarations] = useState({
    fees: 'no',
    dues: 'no',
    library: 'no',
  });

  const [message, setMessage] = useState('');

  const filteredStudents = mockStudents.filter((item) =>
    `${item.name} ${item.scholar} ${item.course}`
      .toLowerCase()
      .includes(studentSearch.toLowerCase()),
  );

  const handleDocumentChange = (document) => {
    setDocuments((prev) =>
      prev.includes(document) ? prev.filter((item) => item !== document) : [...prev, document],
    );
  };

  const handleDeclarationChange = (field, value) => {
    setDeclarations((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveDraft = () => {
    setMessage('Mock draft saved successfully.');
  };

  const handleSubmit = () => {
    setMessage('Mock application submitted. Clearance requests are ready to be sent.');
  };

  const handleStudentSelect = (selectedStudent) => {
    setStudent(selectedStudent);
    setChangeStudentOpen(false);
    setStudentSearch('');
  };

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      {/* Header */}
      <Box mb={2.5}>
        <Breadcrumbs separator={<NavigateNextOutlinedIcon fontSize="small" />} sx={{ mb: 1.5 }}>
          <Typography variant="body2" color="primary">
            TC applications
          </Typography>
          <Typography variant="body2" color="text.secondary">
            New application
          </Typography>
        </Breadcrumbs>

        <Typography variant="h5" fontWeight={800}>
          New TC application
        </Typography>

        <Typography variant="body2" color="text.secondary" mt={0.5}>
          Fill this in at the counter from the student&apos;s paper application.
        </Typography>
      </Box>

      {/* Main layout */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            lg: 'minmax(0, 1.65fr) minmax(300px, 0.9fr)',
          },
          gap: 2,
          alignItems: 'start',
        }}
      >
        {/* Left column */}
        <Box display="flex" flexDirection="column" gap={2}>
          {/* Student */}
          <SectionCard title="Student">
            <Box
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                p: 1.5,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 1.5,
                backgroundColor: 'background.default',
              }}
            >
              <Box display="flex" alignItems="center" gap={1.5}>
                <Avatar
                  sx={{
                    width: 44,
                    height: 44,
                    bgcolor: '#e4eaff',
                    color: '#2449b8',
                    fontWeight: 800,
                  }}
                >
                  {student.initials}
                </Avatar>

                <Box>
                  <Typography fontWeight={800}>{student.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    S/o {student.father} · Scholar no. {student.scholar}
                    {' · '}
                    {student.course} {student.duration}
                  </Typography>
                </Box>
              </Box>

              <Button
                variant="outlined"
                color="inherit"
                onClick={() => setChangeStudentOpen(true)}
                sx={{ borderRadius: 5 }}
              >
                Change
              </Button>
            </Box>

            <Alert
              severity="success"
              variant="outlined"
              icon={<CheckCircleOutlineOutlinedIcon />}
              sx={{ mt: 1.5 }}
            >
              No active TC for this student. Latest result: {student.course}
              {' Year III, Jun 2026 — Pass, First division.'}
            </Alert>
          </SectionCard>

          {/* Leaving details */}
          <SectionCard title="Leaving details">
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 1.5,
              }}
            >
              <TextField
                select
                fullWidth
                label="Last class attended"
                value={lastClass}
                onChange={(event) => setLastClass(event.target.value)}
                size="medium"
              >
                <MenuItem value="B.Com Year I">B.Com Year I</MenuItem>
                <MenuItem value="B.Com Year II">B.Com Year II</MenuItem>
                <MenuItem value="B.Com Year III">B.Com Year III</MenuItem>
                <MenuItem value="BBA Year III">BBA Year III</MenuItem>
                <MenuItem value="BCA Year III">BCA Year III</MenuItem>
              </TextField>

              <TextField
                select
                fullWidth
                label="Reason for leaving"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                size="medium"
              >
                <MenuItem value="Course completed">Course completed</MenuItem>
                <MenuItem value="Higher studies">Higher studies</MenuItem>
                <MenuItem value="Personal reasons">Personal reasons</MenuItem>
                <MenuItem value="Transfer to another college">Transfer to another college</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            </Box>
          </SectionCard>

          {/* Documents */}
          <SectionCard title="Documents enclosed">
            <FormGroup
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: '1fr 1fr',
                  sm: 'repeat(4, minmax(0, 1fr))',
                },
                gap: 1,
              }}
            >
              {documentOptions.map((document) => (
                <Box
                  key={document}
                  sx={{
                    border: '1px solid',
                    borderColor: documents.includes(document) ? 'divider' : 'divider',
                    borderRadius: 2,
                    px: 0.8,
                    display: 'flex',
                    alignItems: 'center',
                    minWidth: 0,
                  }}
                >
                  <FormControlLabel
                    sx={{ m: 0, minWidth: 0 }}
                    control={
                      <Checkbox
                        size="small"
                        checked={documents.includes(document)}
                        onChange={() => handleDocumentChange(document)}
                      />
                    }
                    label={
                      <Typography variant="body2" lineHeight={1.3}>
                        {document}
                      </Typography>
                    }
                  />
                </Box>
              ))}
            </FormGroup>

            <Typography variant="body2" color="text.secondary" mt={1.2}>
              Boxes shown follow the course pattern: years for B.Com, semesters for B.Tech.
            </Typography>
          </SectionCard>

          {/* Student declarations */}
          <SectionCard title="Student’s declarations">
            <DeclarationRow
              label="Any fees pending?"
              value={declarations.fees}
              onChange={(value) => handleDeclarationChange('fees', value)}
            />

            <Divider />

            <DeclarationRow
              label="Any other dues?"
              value={declarations.dues}
              onChange={(value) => handleDeclarationChange('dues', value)}
            />

            <Divider />

            <DeclarationRow
              label="Any library book pending?"
              value={declarations.library}
              onChange={(value) => handleDeclarationChange('library', value)}
            />
          </SectionCard>

          {/* Actions */}
          <Box display="flex" justifyContent="flex-end" flexWrap="wrap" gap={1.2}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={handleSaveDraft}
              sx={{ borderRadius: 5, px: 3 }}
            >
              Save draft
            </Button>

            <Button variant="contained" onClick={handleSubmit} sx={{ borderRadius: 5, px: 3 }}>
              Submit and send for clearance
            </Button>
          </Box>

          {message && (
            <Alert severity="success" onClose={() => setMessage('')}>
              {message}
            </Alert>
          )}
        </Box>

        {/* Right column */}
        <Box display="flex" flexDirection="column" gap={2}>
          <SectionCard title="Clearance will be asked from">
            <Box display="flex" flexDirection="column" gap={1}>
              {departments.map((department) => (
                <Box
                  key={department}
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  gap={1}
                >
                  <Typography variant="body2">{department}</Typography>
                  <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    Required
                  </Typography>
                </Box>
              ))}
            </Box>
          </SectionCard>

          <SectionCard title="What happens next">
            <Box display="flex" flexDirection="column" gap={1.2}>
              <Typography variant="body2">1. Each department marks Clear or Not clear.</Typography>

              <Typography variant="body2">2. When all are clear, you generate the TC.</Typography>

              <Typography variant="body2">
                3. The Principal checks and approves it. Numbers are given at approval.
              </Typography>

              <Typography variant="body2">
                4. Print, then hand it over with photo and signature.
              </Typography>
            </Box>
          </SectionCard>
        </Box>
      </Box>

      {/* Change student dialog */}
      <Dialog
        open={changeStudentOpen}
        onClose={() => setChangeStudentOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Select student</DialogTitle>

        <DialogContent>
          <TextField
            fullWidth
            placeholder="Search by name or scholar number"
            value={studentSearch}
            onChange={(event) => setStudentSearch(event.target.value)}
            InputProps={{
              startAdornment: <SearchOutlinedIcon color="action" sx={{ mr: 1 }} />,
            }}
            sx={{ mt: 1, mb: 2 }}
          />

          <Box display="flex" flexDirection="column" gap={1}>
            {filteredStudents.map((item) => (
              <Button
                key={item.scholar}
                variant="outlined"
                color="inherit"
                onClick={() => handleStudentSelect(item)}
                sx={{
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  p: 1.5,
                  borderRadius: 2,
                }}
              >
                <Avatar
                  sx={{
                    mr: 1.5,
                    bgcolor: '#e4eaff',
                    color: '#2449b8',
                  }}
                >
                  {item.initials}
                </Avatar>

                <Box>
                  <Typography fontWeight={700}>{item.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Scholar no. {item.scholar} · {item.course}
                  </Typography>
                </Box>
              </Button>
            ))}

            {filteredStudents.length === 0 && (
              <Typography color="text.secondary" variant="body2">
                No matching students found.
              </Typography>
            )}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setChangeStudentOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
