import {
  Box,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  MenuItem,
  TextField,
  Tooltip,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import InstituteBadge from './InstituteBadge';
import { useAuth } from '@/hooks/useAuth';

// Shared server-side table used across application modules.
// Sorting, pagination and search are controlled by the parent through useList.
//
// columns: [{ field, header, render?(row), sortable?, width? }]
// params: { page, limit, sort, search }
// rowActions: [{ label, icon, onClick(row), color?, show?(row) }]
//
// Super Admin institute behaviour:
// - instituteColumn adds an Institute column.
// - instituteFilter adds an Institute filter.
// - Both can be independently disabled by individual pages.

export default function DataTable({
  columns: pageColumns,
  instituteColumn = true,
  instituteFilter = true,
  rows,
  total,
  loading,
  error,
  onRetry,
  params,
  onParamsChange,
  onRowClick,
  rowActions = [],
  searchPlaceholder = 'Search',
  emptyText = 'No records found',
}) {
  const { allInstitutes, realInstitutes } = useAuth();

  const showInstitutes = allInstitutes && instituteColumn;
  const showFilter = allInstitutes && instituteFilter;

  const shortCodeOf = (value) => {
    const id = typeof value === 'object' ? value?._id || value?.id : value;

    return (
      realInstitutes.find((institute) => String(institute.id) === String(id))?.shortCode || '\u2014'
    );
  };

  const columns = showInstitutes
    ? [
        {
          field: 'instituteId',
          header: 'Institute',
          render: (row) => <InstituteBadge shortCode={shortCodeOf(row.instituteId)} />,
        },
        ...pageColumns,
      ]
    : pageColumns;

  const columnCount = columns.length + (rowActions.length > 0 ? 1 : 0);

  const sortField = params.sort?.replace(/^-/, '');
  const sortDirection = params.sort?.startsWith('-') ? 'desc' : 'asc';

  // First click sorts ascending; clicking the same column again reverses it.
  const handleSort = (field) => {
    const descending = sortField === field && sortDirection === 'asc';

    onParamsChange({
      sort: descending ? `-${field}` : field,
    });
  };

  const fullWidthRow = (content) => (
    <TableRow>
      <TableCell
        colSpan={columnCount}
        sx={{
          borderBottom: 0,
          py: 4,
        }}
      >
        {content}
      </TableCell>
    </TableRow>
  );

  let body;

  if (error) {
    body = fullWidthRow(<ErrorState error={error} onRetry={onRetry} />);
  } else if (loading) {
    body = Array.from({ length: Math.min(params.limit, 5) }, (_, index) => (
      <TableRow key={index}>
        {Array.from({ length: columnCount }, (__, cell) => (
          <TableCell key={cell}>
            <Skeleton
              variant="text"
              animation="wave"
              sx={{
                width: cell === 0 ? '65%' : '80%',
                maxWidth: 220,
                fontSize: '1rem',
              }}
            />
          </TableCell>
        ))}
      </TableRow>
    ));
  } else if (rows.length === 0) {
    body = fullWidthRow(
      <EmptyState
        title={emptyText}
        description={params.search ? 'Try a different search.' : undefined}
      />,
    );
  } else {
    body = rows.map((row) => (
      <TableRow
        key={row._id}
        hover
        onClick={onRowClick ? () => onRowClick(row) : undefined}
        onKeyDown={
          onRowClick
            ? (event) => {
                if (event.target !== event.currentTarget) return;

                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onRowClick(row);
                }
              }
            : undefined
        }
        tabIndex={onRowClick ? 0 : undefined}
        sx={
          onRowClick
            ? {
                cursor: 'pointer',
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: -2,
                },
              }
            : undefined
        }
      >
        {columns.map((column) => (
          <TableCell
            key={column.field}
            sx={{
              width: column.width,
              verticalAlign: 'middle',
            }}
          >
            {column.render ? column.render(row) : row[column.field]}
          </TableCell>
        ))}

        {rowActions.length > 0 && (
          <TableCell
            align="right"
            sx={{
              whiteSpace: 'nowrap',
              width: 100,
            }}
          >
            {rowActions
              .filter((action) => !action.show || action.show(row))
              .map(({ label, icon: Icon, onClick, color }) => (
                <Tooltip key={label} title={label}>
                  <IconButton
                    aria-label={label}
                    color={color}
                    size="small"
                    onClick={(event) => {
                      event.stopPropagation();
                      onClick(row);
                    }}
                    sx={{
                      mx: 0.25,
                      width: 34,
                      height: 34,
                    }}
                  >
                    <Icon fontSize="small" />
                  </IconButton>
                </Tooltip>
              ))}
          </TableCell>
        )}
      </TableRow>
    ));
  }

  return (
    <Paper
      variant="outlined"
      elevation={0}
      sx={{
        width: '100%',
        overflow: 'hidden',
        borderColor: 'divider',
        borderRadius: 3,
        backgroundColor: 'background.paper',
      }}
    >
      {/* Search and institute filters */}
      <Box
        sx={{
          p: { xs: 1.5, sm: 2 },
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.5,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        {showFilter && (
          <TextField
            select
            label="Institute"
            value={params.instituteId ?? ''}
            onChange={(event) => onParamsChange({ instituteId: event.target.value })}
            sx={{
              minWidth: { xs: '100%', sm: 180 },
              flex: { xs: '1 1 100%', sm: '0 0 auto' },
            }}
          >
            <MenuItem value="">All institutes</MenuItem>

            {realInstitutes.map((institute) => (
              <MenuItem key={institute.id} value={institute.id}>
                {institute.shortCode}
              </MenuItem>
            ))}
          </TextField>
        )}

        <TextField
          type="search"
          label="Search"
          placeholder={searchPlaceholder}
          value={params.search ?? ''}
          onChange={(event) => onParamsChange({ search: event.target.value })}
          sx={{
            minWidth: 0,
            maxWidth: { sm: 380 },
            flex: '1 1 240px',
          }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      {/* Small screens scroll inside the table container. */}
      <TableContainer
        sx={{
          width: '100%',
          overflowX: 'auto',
        }}
      >
        <Table
          sx={{
            minWidth: 640,
            '& .MuiTableCell-root': {
              px: { xs: 1.5, sm: 2 },
              py: 1.5,
              borderColor: 'divider',
            },
            '& .MuiTableBody-root .MuiTableRow-root': {
              height: 48,
            },
            '& .MuiTableBody-root .MuiTableRow-root:last-child .MuiTableCell-root': {
              borderBottom: 0,
            },
          }}
        >
          <TableHead>
            <TableRow
              sx={{
                backgroundColor: 'action.hover',
                '& .MuiTableCell-root': {
                  color: 'text.secondary',
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '0.035em',
                  whiteSpace: 'nowrap',
                  py: 1.5,
                },
              }}
            >
              {columns.map((column) => (
                <TableCell key={column.field} sx={{ width: column.width }}>
                  {column.sortable ? (
                    <TableSortLabel
                      active={sortField === column.field}
                      direction={sortField === column.field ? sortDirection : 'asc'}
                      onClick={() => handleSort(column.field)}
                    >
                      {column.header}
                    </TableSortLabel>
                  ) : (
                    column.header
                  )}
                </TableCell>
              ))}

              {rowActions.length > 0 && <TableCell align="right">Actions</TableCell>}
            </TableRow>
          </TableHead>

          <TableBody>{body}</TableBody>
        </Table>
      </TableContainer>

      {/* Server-side pagination */}
      <TablePagination
        component="div"
        count={total}
        page={total === 0 ? 0 : params.page - 1}
        rowsPerPage={params.limit}
        rowsPerPageOptions={[10, 20, 50, 100]}
        labelRowsPerPage="Rows"
        onPageChange={(_event, page) => onParamsChange({ page: page + 1 })}
        onRowsPerPageChange={(event) =>
          onParamsChange({
            limit: Number(event.target.value),
          })
        }
        sx={{
          borderTop: '1px solid',
          borderColor: 'divider',
          '& .MuiTablePagination-toolbar': {
            minHeight: 56,
            px: { xs: 1, sm: 2 },
            flexWrap: 'wrap',
          },
        }}
      />
    </Paper>
  );
}
