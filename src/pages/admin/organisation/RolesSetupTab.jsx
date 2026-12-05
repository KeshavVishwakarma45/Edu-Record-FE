import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  MenuItem,
  Paper,
  Radio,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';

const institutes = [
  { id: 'ssism', name: 'SSISM', roles: 8, users: 8 },
  { id: 'ssec', name: 'SSEC', roles: 8, users: 8 },
];

const initialRoles = [
  'Institute Admin',
  'Principal',
  'Exam Clerk',
  'TC Clerk',
  'Accounts',
  'Library In-charge',
  'Sports In-charge',
  'Computer Dept In-charge',
];

const cardSx = {
  border: '1px solid #e7e9ef',
  borderRadius: '12px',
  backgroundColor: '#fff',
  boxShadow: 'none',
};

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    backgroundColor: '#fff',
    fontSize: '13px',
    height: 40,
  },
  '& .MuiInputLabel-root': { fontSize: '13px' },
};

const selectSx = {
  borderRadius: '8px',
  backgroundColor: '#fff',
  fontSize: '13px',
  height: 36,
  minWidth: 150,
};

function SectionTitle({ children }) {
  return (
    <Typography
      sx={{
        fontSize: 14,
        fontWeight: 750,
        color: '#171b2b',
        mb: 1.25,
      }}
    >
      {children}
    </Typography>
  );
}

function RoleSetupTab() {
  const [selectedInstitutes, setSelectedInstitutes] = useState(['ssism', 'ssec']);
  const [roleMode, setRoleMode] = useState('combined');
  const [unitName, setUnitName] = useState('Sant Singaji Colleges');
  const [roleEditor, setRoleEditor] = useState('Super Admin only');

  const [roleMappings, setRoleMappings] = useState(() =>
    Object.fromEntries(initialRoles.map((role) => [role, { ssism: role, ssec: role }])),
  );

  const selectedCount = selectedInstitutes.length;
  const totalRoles = roleMode === 'combined' ? 8 : selectedCount * 8;
  const selectedUsers = selectedCount * 8;

  const instituteLabel = useMemo(
    () =>
      institutes
        .filter((item) => selectedInstitutes.includes(item.id))
        .map((item) => item.name)
        .join(' + '),
    [selectedInstitutes],
  );

  const toggleInstitute = (id) => {
    setSelectedInstitutes((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const updateMapping = (role, institute, value) => {
    setRoleMappings((current) => ({
      ...current,
      [role]: {
        ...current[role],
        [institute]: value,
      },
    }));
  };

  const handleCombine = () => {
    window.alert(
      `Prototype only: ${unitName || 'Unit'} is configured for ${
        instituteLabel || 'no institutes'
      } in ${roleMode === 'combined' ? 'combined' : 'separate'} mode.`,
    );
  };

  return (
    <Box
      sx={{
        minHeight: '100%',
        backgroundColor: '#fffaf4',
        px: { xs: 2, md: 3 },
        py: 2.5,
      }}
    >
      <Box sx={{ maxWidth: 1240, mx: 'auto' }}>
        {/* Breadcrumb */}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            mb: 1.75,
            fontSize: 12,
          }}
        >
          <Typography sx={{ color: '#3267d6', fontWeight: 700, fontSize: 12 }}>
            Organisations
          </Typography>

          <Typography sx={{ color: '#9aa0ad' }}>/</Typography>

          <Typography sx={{ color: '#626a7b', fontSize: 12 }}>Units</Typography>
        </Box>

        {/* Page heading */}
        <Typography
          sx={{
            fontSize: { xs: 22, md: 27 },
            fontWeight: 800,
            letterSpacing: '-0.7px',
            color: '#111629',
            lineHeight: 1.2,
          }}
        >
          How should these institutes share roles?
        </Typography>

        <Typography
          sx={{
            mt: 0.7,
            mb: 2,
            color: '#697184',
            fontSize: 12.5,
            lineHeight: 1.6,
          }}
        >
          Students, documents and TCs always stay separate per institute. This only decides whether
          roles are defined once for both, or separately for each.
        </Typography>

        {/* 1. Institutes */}
        <Paper sx={{ ...cardSx, p: { xs: 1.5, md: 2 }, mb: 1.75 }}>
          <SectionTitle>1. Institutes</SectionTitle>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {institutes.map((institute) => {
              const checked = selectedInstitutes.includes(institute.id);

              return (
                <Box
                  key={institute.id}
                  onClick={() => toggleInstitute(institute.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      toggleInstitute(institute.id);
                    }
                  }}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.6,
                    px: 1.2,
                    py: 0.45,
                    border: checked ? '1.5px solid #7b9cf1' : '1px solid #dfe3eb',
                    borderRadius: '9px',
                    backgroundColor: checked ? '#f0f4ff' : '#fff',
                    cursor: 'pointer',
                    minHeight: 40,
                  }}
                >
                  <Checkbox
                    checked={checked}
                    size="small"
                    sx={{
                      p: 0.5,
                      color: '#3267df',
                      '&.Mui-checked': { color: '#3267df' },
                    }}
                  />

                  <Typography
                    sx={{
                      px: 0.8,
                      py: 0.35,
                      borderRadius: 1,
                      backgroundColor: institute.id === 'ssism' ? '#ffede4' : '#e7edff',
                      color: institute.id === 'ssism' ? '#2a2730' : '#3158b4',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    {institute.name}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: 12,
                      fontWeight: 650,
                      color: '#34394a',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {institute.roles} roles · {institute.users} users
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Paper>

        {/* 2. Role mode */}
        <Paper sx={{ ...cardSx, p: { xs: 1.5, md: 2 }, mb: 1.75 }}>
          <SectionTitle>2. Role mode</SectionTitle>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 1.5,
            }}
          >
            {/* Keep separate */}
            <Box
              onClick={() => setRoleMode('separate')}
              sx={{
                border: roleMode === 'separate' ? '2px solid #4d7df0' : '1px solid #e6e8ef',
                borderRadius: '10px',
                p: 1.5,
                cursor: 'pointer',
                backgroundColor: '#fff',
              }}
            >
              <FormControlLabel
                sx={{ m: 0, alignItems: 'flex-start' }}
                control={
                  <Radio
                    checked={roleMode === 'separate'}
                    size="small"
                    sx={{
                      p: 0.5,
                      mr: 0.7,
                      color: '#aab0bd',
                      '&.Mui-checked': { color: '#3267df' },
                    }}
                  />
                }
                label={
                  <Typography sx={{ fontWeight: 750, fontSize: 13, mt: 0.15 }}>
                    Keep separate
                  </Typography>
                }
              />

              <Typography
                sx={{
                  color: '#626a7b',
                  fontSize: 11.5,
                  lineHeight: 1.5,
                  mt: 0.5,
                }}
              >
                Each institute keeps its own 8 roles and its own admin. A change in SSISM roles
                never affects SSEC.
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 0.75,
                  mt: 1,
                }}
              >
                <Box
                  sx={{
                    p: 1,
                    borderRadius: 1.5,
                    backgroundColor: '#ffede4',
                  }}
                >
                  <Typography sx={{ fontSize: 11, fontWeight: 800 }}>SSISM</Typography>
                  <Typography sx={{ fontSize: 10.5, color: '#555' }}>
                    8 own roles
                    <br />
                    SSISM admin
                  </Typography>
                </Box>

                <Box
                  sx={{
                    p: 1,
                    borderRadius: 1.5,
                    backgroundColor: '#e5eaff',
                  }}
                >
                  <Typography sx={{ fontSize: 11, fontWeight: 800 }}>SSEC</Typography>
                  <Typography sx={{ fontSize: 10.5, color: '#526aa7' }}>
                    8 own roles
                    <br />
                    SSEC admin
                  </Typography>
                </Box>
              </Box>

              <Typography sx={{ mt: 0.9, fontSize: 10.5, color: '#626a7b' }}>
                16 roles to maintain in total
              </Typography>
            </Box>

            {/* Combine as one unit */}
            <Box
              onClick={() => setRoleMode('combined')}
              sx={{
                border: roleMode === 'combined' ? '2px solid #4d7df0' : '1px solid #e6e8ef',
                borderRadius: '10px',
                p: 1.5,
                cursor: 'pointer',
                backgroundColor: roleMode === 'combined' ? '#f0f3ff' : '#fff',
              }}
            >
              <FormControlLabel
                sx={{ m: 0, alignItems: 'flex-start' }}
                control={
                  <Radio
                    checked={roleMode === 'combined'}
                    size="small"
                    sx={{
                      p: 0.5,
                      mr: 0.7,
                      color: '#aab0bd',
                      '&.Mui-checked': { color: '#3267df' },
                    }}
                  />
                }
                label={
                  <Typography
                    sx={{
                      fontWeight: 750,
                      fontSize: 13,
                      mt: 0.15,
                      color: '#2858c5',
                    }}
                  >
                    Combine as one unit
                  </Typography>
                }
              />

              <Typography
                sx={{
                  color: '#34394a',
                  fontSize: 11.5,
                  lineHeight: 1.5,
                  mt: 0.5,
                }}
              >
                Both institutes use one shared set of 8 roles. Change a role once and it applies to
                both. Institute admins still manage their own users.
              </Typography>

              <Box
                sx={{
                  mt: 0.9,
                  py: 0.7,
                  border: '1px solid #7898ed',
                  borderRadius: 1.5,
                  backgroundColor: '#fff',
                  textAlign: 'center',
                }}
              >
                <Typography sx={{ fontSize: 10.5, fontWeight: 750 }}>
                  Unit: 8 shared roles
                </Typography>
              </Box>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 0.75,
                  mt: 0.75,
                }}
              >
                <Box
                  sx={{
                    p: 0.8,
                    borderRadius: 1.5,
                    backgroundColor: '#ffede4',
                  }}
                >
                  <Typography sx={{ fontSize: 10.5, fontWeight: 750 }}>
                    SSISM · own records
                  </Typography>
                </Box>

                <Box
                  sx={{
                    p: 0.8,
                    borderRadius: 1.5,
                    backgroundColor: '#e1e8ff',
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 10.5,
                      fontWeight: 750,
                      color: '#3158b4',
                    }}
                  >
                    SSEC · own records
                  </Typography>
                </Box>
              </Box>

              <Typography
                sx={{
                  mt: 0.9,
                  fontSize: 10.5,
                  fontWeight: 750,
                  color: '#3158b4',
                }}
              >
                8 roles to maintain in total
              </Typography>
            </Box>
          </Box>
        </Paper>

        {/* 3. Unit details */}
        <Paper sx={{ ...cardSx, p: { xs: 1.5, md: 2 }, mb: 1.75 }}>
          <SectionTitle>3. Unit details</SectionTitle>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 1.5,
            }}
          >
            <Box>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  mb: 0.55,
                  color: '#34394a',
                }}
              >
                Unit name
              </Typography>

              <TextField
                fullWidth
                size="small"
                value={unitName}
                onChange={(event) => setUnitName(event.target.value)}
                sx={fieldSx}
              />
            </Box>

            <Box>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 700,
                  mb: 0.55,
                  color: '#34394a',
                }}
              >
                Who edits the shared roles
              </Typography>

              <FormControl fullWidth size="small">
                <Select
                  value={roleEditor}
                  onChange={(event) => setRoleEditor(event.target.value)}
                  sx={selectSx}
                >
                  <MenuItem value="Super Admin only">Super Admin only</MenuItem>
                  <MenuItem value="Institute Admins">Institute Admins</MenuItem>
                  <MenuItem value="Both Super Admin and Institute Admins">
                    Both Super Admin and Institute Admins
                  </MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>
        </Paper>

        {/* 4. Match the roles */}
        <Paper sx={{ ...cardSx, mb: 1.75, overflow: 'hidden' }}>
          <Box sx={{ p: { xs: 1.5, md: 2 }, pb: 1.2 }}>
            <SectionTitle>4. Match the roles</SectionTitle>

            <Typography sx={{ fontSize: 11.5, color: '#687083', mt: -0.7 }}>
              Roles with the same name are matched for you. Users keep the role they have now, under
              its shared name.
            </Typography>
          </Box>

          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small" sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#fffaf4' }}>
                  {['SHARED ROLE', 'FROM SSISM', 'FROM SSEC', 'USERS'].map((heading) => (
                    <TableCell
                      key={heading}
                      sx={{
                        fontSize: 10,
                        fontWeight: 800,
                        color: '#697184',
                        py: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {heading}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {initialRoles.map((role) => (
                  <TableRow key={role} hover>
                    <TableCell
                      sx={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: '#252a3a',
                        py: 0.65,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {role}
                    </TableCell>

                    {['ssism', 'ssec'].map((institute) => (
                      <TableCell key={institute} sx={{ py: 0.55 }}>
                        <FormControl size="small">
                          <Select
                            value={roleMappings[role][institute]}
                            onChange={(event) => updateMapping(role, institute, event.target.value)}
                            sx={{
                              ...selectSx,
                              minWidth: { xs: 165, md: 180 },
                              height: 34,
                            }}
                          >
                            {initialRoles.map((option) => (
                              <MenuItem key={option} value={option}>
                                {option}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </TableCell>
                    ))}

                    <TableCell
                      align="center"
                      sx={{
                        fontSize: 11,
                        fontWeight: 650,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      2 (1 + 1)
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        </Paper>

        {/* Bottom summary and actions */}
        <Paper
          sx={{
            ...cardSx,
            p: { xs: 1.5, md: 2 },
            display: 'flex',
            alignItems: { xs: 'stretch', md: 'center' },
            justifyContent: 'space-between',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 1.5,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 12, fontWeight: 800, color: '#202538' }}>
              {totalRoles} roles become{' '}
              {roleMode === 'combined' ? '8 shared roles' : 'separate institute roles'} ·{' '}
              {selectedUsers} users keep their access
            </Typography>

            <Typography
              sx={{
                fontSize: 10.5,
                color: '#697184',
                mt: 0.35,
                maxWidth: 700,
                lineHeight: 1.5,
              }}
            >
              Records stay separate. A user still works only in the institutes given to them. You
              can split the unit later — each institute gets its own copy of the roles back.
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'flex',
              gap: 1,
              justifyContent: 'flex-end',
              flexShrink: 0,
            }}
          >
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => window.history.back()}
              sx={{
                borderColor: '#cbd0da',
                color: '#252a3a',
                borderRadius: 6,
                textTransform: 'none',
                fontWeight: 700,
                px: 2.2,
              }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              onClick={handleCombine}
              sx={{
                backgroundColor: '#3267df',
                borderRadius: 6,
                textTransform: 'none',
                fontWeight: 750,
                px: 2.3,
                boxShadow: 'none',
                '&:hover': {
                  backgroundColor: '#2858c5',
                  boxShadow: 'none',
                },
              }}
            >
              {roleMode === 'combined' ? 'Combine into unit' : 'Keep institutes separate'}
            </Button>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
}

export default RoleSetupTab;
