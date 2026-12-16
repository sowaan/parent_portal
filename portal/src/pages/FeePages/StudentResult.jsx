import { useMemo, useState } from "react";
import { useFrappeGetCall } from "frappe-react-sdk";
import { CardClass, TableHeaderClass } from "../../common/CommonClasses";
import { IconPrint } from "../../common/Icons";
import SelectField from "../../components/Fields/SelectField";

// Result printing is switched off for now. Set to true to bring back the
// "Print Result" button (icon + text). The backend endpoint is untouched.
const SHOW_PRINT_RESULT = false;

// maxKey: the "XX Max" field that decides whether the column is shown. A column
// (and its Max column) is hidden when no course row in the card has that max > 0.
// Columns without a maxKey (Max Marks, Obtained) are always shown.
const SCORE_COLUMNS = [
  { key: "sr", label: "SR", commentKey: "comment_sr", maxKey: "sr_max" },
  { key: "sr_max", label: "SR Max", maxKey: "sr_max" },
  { key: "a", label: "A", commentKey: "comment_a", maxKey: "a_max" },
  { key: "a_max", label: "A Max", maxKey: "a_max" },
  { key: "a1", label: "A1", commentKey: "comment_a1", maxKey: "a1_max" },
  { key: "a1_max", label: "A1 Max", maxKey: "a1_max" },
  { key: "a2", label: "A2", commentKey: "comment_a2", maxKey: "a2_max" },
  { key: "a2_max", label: "A2 Max", maxKey: "a2_max" },
  { key: "se", label: "SE", commentKey: "comment_se", maxKey: "se_max" },
  { key: "se_max", label: "SE Max", maxKey: "se_max" },
  { key: "pba", label: "PBA", commentKey: "comment_pba", maxKey: "pba_max" },
  { key: "pba_max", label: "PBA Max", maxKey: "pba_max" },
  { key: "obtained_marks", label: "Obtained" },
  { key: "maximum_marks", label: "Max Marks" },
];

const getVisibleColumns = (rows) =>
  SCORE_COLUMNS.filter(
    (col) =>
      !col.maxKey || rows.some((row) => Number(row[col.maxKey] || 0) > 0)
  );

const formatMark = (value) => {
  const num = Number(value || 0);
  if (Number.isNaN(num)) return "0";
  return Number(num.toFixed(2)).toString();
};

const computeTotals = (rows) => {
  const totals = {};
  for (const col of SCORE_COLUMNS) {
    totals[col.key] = 0;
  }
  for (const row of rows) {
    for (const col of SCORE_COLUMNS) {
      totals[col.key] += Number(row[col.key] || 0);
    }
  }
  return totals;
};

const StudentResult = () => {
  const { data, isLoading, error } = useFrappeGetCall(
    "parent_portal.parent_portal.api.get_academic_results"
  );

  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("");

  const payload = useMemo(() => data?.message || {}, [data]);
  const students = payload.students || [];
  const academicYears = payload.academic_years || [];
  const trimesterTypes = payload.trimester_types || [];
  const allResults = useMemo(() => payload.results || [], [payload]);

  // Students load asynchronously, so the default child can't live in useState's
  // initial value. Use the parent's pick if any, otherwise the first child that
  // has results (falling back to the first child when none do).
  const defaultStudent =
    students.find((stu) => allResults.some((r) => r.student_id === stu.name))
      ?.name ||
    students[0]?.name ||
    "";
  const activeStudent = selectedStudent || defaultStudent;

  // Only the most recent academic year is shown and offered; older years are not
  // available at all. academicYears arrives newest-first from the API.
  const recentYear = academicYears[0] || "";

  const filteredResults = useMemo(() => {
    return allResults.filter((item) => {
      if (activeStudent && item.student_id !== activeStudent) return false;
      if (recentYear && item.academic_year !== recentYear) return false;
      if (selectedTerm && item.trimester_type !== selectedTerm) return false;
      return true;
    });
  }, [allResults, activeStudent, recentYear, selectedTerm]);

  const handlePrint = (studentId, academicResult) => {
    const params = new URLSearchParams({
      student: studentId,
      academic_result: academicResult,
    });
    window.open(
      `/api/method/parent_portal.parent_portal.api.download_student_result_pdf?${params.toString()}`,
      "_blank"
    );
  };

  // The default child isn't a "filter" the parent applied, so don't count it.
  const hasActiveFilters = Boolean(
    (activeStudent && activeStudent !== defaultStudent) || selectedTerm
  );

  return (
    <div className="flex flex-col gap-6">
      <div className={CardClass}>
        <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className={`${TableHeaderClass} text-xl`}>Student Result</h2>
            <p className="text-sm text-body dark:text-bodydark">
              Please choose a student and term to view their academic results.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSelectedStudent("");
                setSelectedTerm("");
              }}
              className="inline-flex items-center justify-center rounded-md border border-stroke py-2 px-4 text-sm font-medium text-black hover:bg-gray-2 dark:border-strokedark dark:text-white dark:hover:bg-meta-4"
            >
              Reset Filters
            </button>
          )}
        </div>

        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <SelectField
            label="Student"
            selectedOption={activeStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
            options={
              <>
                {students.map((stu) => (
                  <option key={stu.name} value={stu.name}>
                    {stu.student_name} ({stu.name})
                  </option>
                ))}
              </>
            }
          />
          <SelectField
            label="Academic Year"
            selectedOption={recentYear}
            onChange={() => {}}
            options={
              recentYear ? (
                <option key={recentYear} value={recentYear}>
                  {recentYear}
                </option>
              ) : null
            }
          />
          <SelectField
            label="Term"
            selectedOption={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            options={
              <>
                <option value="">All Terms</option>
                {trimesterTypes.map((term) => (
                  <option key={term} value={term}>
                    {term}
                  </option>
                ))}
              </>
            }
          />
        </div>
      </div>

      {isLoading ? (
        <div className={`${CardClass} py-10 text-center text-body dark:text-bodydark`}>
          Loading academic results...
        </div>
      ) : error ? (
        <div className={`${CardClass} py-6 text-center text-danger`}>
          Failed to load academic results. Please refresh and try again.
        </div>
      ) : filteredResults.length === 0 ? (
        <div className={`${CardClass} py-10 text-center text-body dark:text-bodydark`}>
          No academic results found.
        </div>
      ) : (
        filteredResults.map((card) => {
          const totals = computeTotals(card.students_result || []);
          const visibleColumns = getVisibleColumns(card.students_result || []);
          return (
            <div
              key={`${card.academic_result}-${card.student_id}`}
              className={CardClass}
            >
              <div className="mb-4 flex flex-col gap-3 border-b border-stroke pb-4 dark:border-strokedark sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-lg font-bold text-black dark:text-white">
                    {card.student_name}
                    <span className="ml-2 text-sm font-normal text-body dark:text-bodydark">
                      (ID: {card.student_id}
                      {card.group_roll_number
                        ? ` · Roll #${card.group_roll_number}`
                        : ""}
                      )
                    </span>
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-medium">
                    {card.academic_year && (
                      <span className="rounded bg-primary bg-opacity-10 py-1 px-2.5 text-primary">
                        Year: {card.academic_year}
                      </span>
                    )}
                    {card.trimester_type && (
                      <span className="rounded bg-secondary bg-opacity-20 py-1 px-2.5 text-black dark:text-white">
                        Term: {card.trimester_type}
                      </span>
                    )}
                    {card.student_group && (
                      <span className="rounded bg-gray-2 py-1 px-2.5 text-black dark:bg-meta-4 dark:text-white">
                        Class: {card.student_group}
                      </span>
                    )}
                    {card.assessment_group && (
                      <span className="rounded bg-gray-2 py-1 px-2.5 text-body dark:bg-meta-4 dark:text-bodydark">
                        {card.assessment_group}
                      </span>
                    )}
                    {card.date && (
                      <span className="rounded bg-gray-2 py-1 px-2.5 text-body dark:bg-meta-4 dark:text-bodydark">
                        Date: {card.date}
                      </span>
                    )}
                    {card.attendance_total > 0 && (
                      <span className="rounded bg-success bg-opacity-10 py-1 px-2.5 text-success">
                        Attendance: {card.attendance_present}/
                        {card.attendance_total}
                      </span>
                    )}
                  </div>
                </div>

                {SHOW_PRINT_RESULT && (
                  <button
                    type="button"
                    disabled={!card.can_print}
                    onClick={() =>
                      handlePrint(card.student_id, card.academic_result)
                    }
                    title={
                      card.can_print
                        ? `Print (${card.print_format || "Result Card"})`
                        : "Clear pending fees to print result"
                    }
                    className={`inline-flex shrink-0 items-center gap-2 rounded-md border py-1.5 px-4 text-sm font-medium ${
                      card.can_print
                        ? "border-primary text-primary hover:bg-primary hover:text-white"
                        : "cursor-not-allowed border-stroke text-body opacity-60 dark:border-strokedark dark:text-bodydark"
                    }`}
                  >
                    <IconPrint className="h-4 w-4" />
                    <span>Print Result</span>
                  </button>
                )}
              </div>

              <div className="mb-4 overflow-x-auto">
                <table className="w-full min-w-[980px] table-auto text-left text-sm">
                  <thead>
                    <tr className="bg-gray-2 text-black dark:bg-meta-4 dark:text-white">
                      <th className="py-3 px-3 font-semibold">Course</th>
                      {visibleColumns.map((col) => (
                        <th
                          key={col.key}
                          className="py-3 px-2.5 text-right font-semibold whitespace-nowrap"
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(card.students_result || []).map((row) => (
                      <tr
                        key={row.name || row.course}
                        className="border-b border-stroke hover:bg-gray-2/60 dark:border-strokedark dark:hover:bg-meta-4/50"
                      >
                        <td className="py-2.5 px-3 font-medium text-black dark:text-white whitespace-nowrap">
                          {row.course}
                        </td>
                        {visibleColumns.map((col) => {
                          const comment = col.commentKey
                            ? row[col.commentKey]
                            : "";
                          const isAbsent =
                            comment &&
                            comment.toUpperCase().includes("ABS");
                          return (
                            <td
                              key={col.key}
                              title={comment || undefined}
                              className={`py-2.5 px-2.5 text-right whitespace-nowrap ${
                                col.key === "obtained_marks"
                                  ? "font-semibold text-black dark:text-white"
                                  : "text-black dark:text-white"
                              }`}
                            >
                              {/* Per-course rule: a mark (and its Max) only shows when this
                                  course's own Max > 0; otherwise a dash, not a misleading 0. */}
                              <div>
                                {col.maxKey && !(Number(row[col.maxKey]) > 0)
                                  ? "–"
                                  : formatMark(row[col.key])}
                              </div>
                              {comment && (
                                <div
                                  className={`text-[10px] leading-tight ${
                                    isAbsent
                                      ? "font-semibold text-danger"
                                      : "text-body dark:text-bodydark"
                                  }`}
                                >
                                  {comment}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-2 font-bold text-black dark:bg-meta-4 dark:text-white">
                      <td className="py-2.5 px-3">Total</td>
                      {visibleColumns.map((col) => (
                        <td
                          key={col.key}
                          className="py-2.5 px-2.5 text-right whitespace-nowrap"
                        >
                          {formatMark(totals[col.key])}
                        </td>
                      ))}
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default StudentResult;
