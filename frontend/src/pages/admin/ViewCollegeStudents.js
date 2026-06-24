import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

import { adminAPI } from '../../services/api';

const ViewCollegeStudents = () => {
  const navigate = useNavigate();
  const { collegeId } = useParams();
  const { logout } = useAuth();
  const [students, setStudents] = useState([]);
  const [college, setCollege] = useState(null);
  const [loading, setLoading] = useState(true);
 
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showDocumentsModal, setShowDocumentsModal] = useState(false);
  const [studentDocuments, setStudentDocuments] = useState([]);
  const [loadingDocuments, setLoadingDocuments] = useState(false);

   const [filters, setFilters] = useState({
    year: '',
    branch: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  });


  useEffect(() => {
    fetchStudents();
  }, [collegeId, filters, pagination.page]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const response = await adminAPI.getCollegeStudentsWithDocuments(collegeId, {  ...filters,
        page: pagination.page,
        limit: pagination.limit
      });

      setStudents(response.data.students || []);
      setCollege(response.data.college);
      setPagination({
        ...pagination,
        total: response.data.pagination.total,
        pages: response.data.pagination.pages
      });

    } catch (error) {
      console.error('Error fetching students:', error);
      alert('Error loading students');
    } finally {
      setLoading(false);
    }
  };

   const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value
    });
    setPagination({ ...pagination, page: 1 });
  };

  const handlePageChange = (newPage) => {
    setPagination({ ...pagination, page: newPage });
  };

  const viewDocuments = async (student) => {
    setSelectedStudent(student);
    setShowDocumentsModal(true);
    setLoadingDocuments(true);

    try {
      const response = await adminAPI.getStudentDocuments(student._id);
      setStudentDocuments(response.data.documents || []);
    } catch (error) {
      alert('Error loading documents');
      setShowDocumentsModal(false);
    } finally {
      setLoadingDocuments(false);
    }
  };
    // FIXED: View document WITHOUT token in URL
const handleViewDocument = async (id) => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      `http://localhost:5000/api/admin/document/view/${id}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    // ❌ response.json() hatao
    // ✅ blob use karo
    const blob = await response.blob();

    const fileURL = URL.createObjectURL(blob);
    window.open(fileURL, "_blank");

  } catch (error) {
    console.error("Error:", error);
  }
};



  const handleDeleteDocument = async (documentId) => {
    if (!window.confirm('Delete this document? This action cannot be undone.')) return;

    try {
      await adminAPI.deleteDocument(documentId);
      alert('Document deleted successfully');
      // Refresh documents
      viewDocuments(selectedStudent);
      // Refresh students list to update counts
      fetchStudents();
    } catch (error) {
      alert('Error: ' + (error.response?.data?.error || error.message));
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
       <nav className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/admin/dashboard')}
                className="text-purple-600 hover:text-purple-700 font-medium"
              >
                ← Back to Dashboard
              </button>
              <span className="text-gray-300">|</span>
              <h1 className="text-xl font-bold text-gray-900">College Students</h1>
            </div>
            <div className="flex items-center">
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
      {/* College Info */}
        {college && (
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl p-6 text-white mb-8">
            <h2 className="text-2xl font-bold mb-2">{college.name}</h2>
            <div className="flex space-x-6 text-purple-100">
              <p>College Code: {college.code}</p>
              <p>Total Students: {pagination.total}</p>
            </div>
          </div>
        )}
      <div className="max-w-7xl mx-auto px-4">
      <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Year
              </label>
              <select
                name="year"
                value={filters.year}
                onChange={handleFilterChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Years</option>
                <option value="FE">FE (First Year)</option>
                <option value="SE">SE (Second Year)</option>
                <option value="TE">TE (Third Year)</option>
                <option value="BE">BE (Fourth Year)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Filter by Branch
              </label>
              <input
                type="text"
                name="branch"
                value={filters.branch}
                onChange={handleFilterChange}
                placeholder="e.g., Computer Engineering"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Search Student
              </label>
              <input
                type="text"
                name="search"
                value={filters.search}
                onChange={handleFilterChange}
                placeholder="Name, GR Number, Email"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={fetchStudents}
                className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>

        {/* Students Table */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : students.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <span className="text-6xl">📭</span>
            <p className="text-gray-500 mt-4">No students found</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">GR Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Year</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Branch</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Documents</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {students.map((student) => (
                  <tr key={student._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{student.studentName}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{student.grNumber}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{student.email}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{student.academicYear}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{student.branch}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex flex-col space-y-1">
                        <span className="text-sm font-bold text-gray-900">
                          {student.documentStats.total} Total
                        </span>
                        <div className="flex justify-center space-x-2 text-xs">
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded">
                            ✓ {student.documentStats.verified}
                          </span>
                          <span className="px-2 py-0.5 bg-yellow-100 text-yellow-800 rounded">
                            ⏳ {student.documentStats.pending}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => viewDocuments(student)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        📄 View Documents
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Documents Modal */}
      {showDocumentsModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b sticky top-0 bg-white">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-2xl font-bold">{selectedStudent.studentName}'s Documents</h3>
                  <p className="text-sm text-gray-500">GR: {selectedStudent.grNumber} | Email: {selectedStudent.email}</p>
                </div>
                <button
                  onClick={() => setShowDocumentsModal(false)}
                  className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center hover:bg-gray-300"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6">
              {loadingDocuments ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-4 text-gray-600">Loading documents...</p>
                </div>
              ) : studentDocuments.length === 0 ? (
                <div className="text-center py-12">
                  <span className="text-6xl">📭</span>
                  <p className="text-gray-500 mt-4">No documents uploaded yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {studentDocuments.map((doc) => (
                    <div key={doc._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                              <span className="text-2xl">📄</span>
                            </div>
                            <div>
                              <h4 className="font-semibold text-lg">{doc.documentTitle}</h4>
                              <p className="text-sm text-gray-500">{doc.documentType}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600">Status:</span>
                              <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                                doc.status === 'verified' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                              }`}>
                                {doc.status === 'verified' ? '✓ Verified' : '⏳ Pending'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-600">Uploaded:</span>
                              <span className="ml-2 text-gray-900">{new Date(doc.uploadedAt).toLocaleDateString()}</span>
                            </div>
                            <div>
                              <span className="text-gray-600">File Size:</span>
                              <span className="ml-2 text-gray-900">{(doc.fileSize / 1024).toFixed(2)} KB</span>
                            </div>
                            {doc.blockchainTxHash && (
                              <div>
                                <span className="text-gray-600">Blockchain:</span>
                                <span className="ml-2 text-green-600 text-xs">✓ Verified</span>
                              </div>
                            )}
                          </div>

                          <div className="mt-3">
                            <div className="text-xs text-gray-600 mb-1">SHA-256 Hash:</div>
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-800 break-all block">
                              {doc.sha256Hash}
                            </code>
                          </div>

                          {doc.blockchainTxHash && (
                            <div className="mt-2">
                              <div className="text-xs text-gray-600 mb-1">Blockchain TX Hash:</div>
                              <code className="text-xs bg-blue-50 px-2 py-1 rounded text-blue-800 break-all block">
                                {doc.blockchainTxHash}
                              </code>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex space-x-3 mt-4 pt-4 border-t">
                        <button
                          onClick={() => handleViewDocument(doc._id)}
                          className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                        >
                          👁️ View Document
                        </button>
                        <button
                          onClick={() => handleDeleteDocument(doc._id)}
                          className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                        >
                          🗑️ Delete Document
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-6 border-t">
              <button
                onClick={() => setShowDocumentsModal(false)}
                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                Close
              </button>
            </div>
          </div>
          
        </div>
      )}
    </div>
  );
};

export default ViewCollegeStudents;






// // ========== ViewCollegeStudents.js ==========
// import React, { useState, useEffect } from 'react';
// import { useNavigate, useParams } from 'react-router-dom';
// import { useAuth } from '../../context/AuthContext';
// import { adminAPI } from '../../services/api';

// const ViewCollegeStudents = () => {
//   const navigate = useNavigate();
//   const { collegeId } = useParams();
//   const { logout } = useAuth();
//   const [college, setCollege] = useState(null);
//   const [students, setStudents] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [filters, setFilters] = useState({
//     year: '',
//     branch: '',
//     search: ''
//   });
//   const [pagination, setPagination] = useState({
//     page: 1,
//     limit: 20,
//     total: 0,
//     pages: 0
//   });

//   useEffect(() => {
//     fetchStudents();
//   }, [filters, pagination.page]);

//   const fetchStudents = async () => {
//     setLoading(true);
//     try {
//       const response = await adminAPI.getCollegeStudents(collegeId, {
//         ...filters,
//         page: pagination.page,
//         limit: pagination.limit
//       });

//       setCollege(response.data.college);
//       setStudents(response.data.students || []);
//       setPagination({
//         ...pagination,
//         total: response.data.pagination.total,
//         pages: response.data.pagination.pages
//       });
//     } catch (error) {
//       console.error('Error fetching students:', error);
//       alert('Error loading students');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleFilterChange = (e) => {
//     setFilters({
//       ...filters,
//       [e.target.name]: e.target.value
//     });
//     setPagination({ ...pagination, page: 1 });
//   };

//   const handlePageChange = (newPage) => {
//     setPagination({ ...pagination, page: newPage });
//   };

//   return (
//     <div className="min-h-screen bg-gray-100">
//       {/* Header */}
//       <nav className="bg-white shadow-sm border-b border-gray-200">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
//           <div className="flex justify-between h-16">
//             <div className="flex items-center space-x-4">
//               <button
//                 onClick={() => navigate('/admin/dashboard')}
//                 className="text-purple-600 hover:text-purple-700 font-medium"
//               >
//                 ← Back to Dashboard
//               </button>
//               <span className="text-gray-300">|</span>
//               <h1 className="text-xl font-bold text-gray-900">College Students</h1>
//             </div>
//             <div className="flex items-center">
//               <button
//                 onClick={logout}
//                 className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
//               >
//                 Logout
//               </button>
//             </div>
//           </div>
//         </div>
//       </nav>

//       <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
//         {/* College Info */}
//         {college && (
//           <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl p-6 text-white mb-8">
//             <h2 className="text-2xl font-bold mb-2">{college.name}</h2>
//             <div className="flex space-x-6 text-purple-100">
//               <p>College Code: {college.code}</p>
//               <p>Total Students: {pagination.total}</p>
//             </div>
//           </div>
//         )}

//         {/* Filters */}
//         <div className="bg-white rounded-xl shadow-sm p-4 mb-6">
//           <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Filter by Year
//               </label>
//               <select
//                 name="year"
//                 value={filters.year}
//                 onChange={handleFilterChange}
//                 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
//               >
//                 <option value="">All Years</option>
//                 <option value="FE">FE (First Year)</option>
//                 <option value="SE">SE (Second Year)</option>
//                 <option value="TE">TE (Third Year)</option>
//                 <option value="BE">BE (Fourth Year)</option>
//               </select>
//             </div>

//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Filter by Branch
//               </label>
//               <input
//                 type="text"
//                 name="branch"
//                 value={filters.branch}
//                 onChange={handleFilterChange}
//                 placeholder="e.g., Computer Engineering"
//                 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
//               />
//             </div>

//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Search Student
//               </label>
//               <input
//                 type="text"
//                 name="search"
//                 value={filters.search}
//                 onChange={handleFilterChange}
//                 placeholder="Name, GR Number, Email"
//                 className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
//               />
//             </div>

//             <div className="flex items-end">
//               <button
//                 onClick={fetchStudents}
//                 className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
//               >
//                 Apply Filters
//               </button>
//             </div>
//           </div>
//         </div>

//         {/* Students Table */}
//         <div className="bg-white rounded-xl shadow-sm overflow-hidden">
//           <div className="px-6 py-4 border-b border-gray-200">
//             <h3 className="text-lg font-semibold text-gray-900">
//               Students List ({pagination.total} total)
//             </h3>
//           </div>

//           {loading ? (
//             <div className="text-center py-12">
//               <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
//               <p className="mt-4 text-gray-600">Loading students...</p>
//             </div>
//           ) : students.length === 0 ? (
//             <div className="text-center py-12">
//               <span className="text-6xl mb-4 block">📭</span>
//               <p className="text-gray-500 text-lg">No students found</p>
//               <p className="text-gray-400 text-sm mt-2">
//                 {filters.year || filters.branch || filters.search
//                   ? 'Try adjusting your filters'
//                   : 'This college has not added any students yet'}
//               </p>
//             </div>
//           ) : (
//             <div className="overflow-x-auto">
//               <table className="min-w-full divide-y divide-gray-200">
//                 <thead className="bg-gray-50">
//                   <tr>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       Student Name
//                     </th>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       GR Number
//                     </th>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       Roll Number
//                     </th>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       Email
//                     </th>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       Year
//                     </th>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       Branch
//                     </th>
//                     <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
//                       Created On
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody className="bg-white divide-y divide-gray-200">
//                   {students.map((student) => (
//                     <tr key={student._id} className="hover:bg-gray-50">
//                       <td className="px-6 py-4 whitespace-nowrap">
//                         <div className="flex items-center">
//                           <div className="flex-shrink-0 h-10 w-10 bg-purple-100 rounded-full flex items-center justify-center">
//                             <span className="text-purple-600 font-semibold text-sm">
//                               {student.studentName.charAt(0).toUpperCase()}
//                             </span>
//                           </div>
//                           <div className="ml-4">
//                             <div className="text-sm font-medium text-gray-900">
//                               {student.studentName}
//                             </div>
//                           </div>
//                         </div>
//                       </td>
//                       <td className="px-6 py-4 whitespace-nowrap">
//                         <div className="text-sm text-gray-900">{student.grNumber}</div>
//                       </td>
//                       <td className="px-6 py-4 whitespace-nowrap">
//                         <div className="text-sm text-gray-900">{student.rollNumber}</div>
//                       </td>
//                       <td className="px-6 py-4 whitespace-nowrap">
//                         <div className="text-sm text-gray-500">{student.email}</div>
//                       </td>
//                       <td className="px-6 py-4 whitespace-nowrap">
//                         <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
//                           {student.academicYear}
//                         </span>
//                       </td>
//                       <td className="px-6 py-4 whitespace-nowrap">
//                         <div className="text-sm text-gray-900">{student.branch}</div>
//                       </td>
//                       <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
//                         {new Date(student.createdAt).toLocaleDateString()}
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           )}

//           {/* Pagination */}
//           {pagination.pages > 1 && (
//             <div className="bg-gray-50 px-4 py-3 flex items-center justify-between border-t border-gray-200">
//               <div className="flex-1 flex justify-between sm:hidden">
//                 <button
//                   onClick={() => handlePageChange(pagination.page - 1)}
//                   disabled={pagination.page === 1}
//                   className={`relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md ${
//                     pagination.page === 1
//                       ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
//                       : 'bg-white text-gray-700 hover:bg-gray-50'
//                   }`}
//                 >
//                   Previous
//                 </button>
//                 <button
//                   onClick={() => handlePageChange(pagination.page + 1)}
//                   disabled={pagination.page === pagination.pages}
//                   className={`ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md ${
//                     pagination.page === pagination.pages
//                       ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
//                       : 'bg-white text-gray-700 hover:bg-gray-50'
//                   }`}
//                 >
//                   Next
//                 </button>
//               </div>
//               <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
//                 <div>
//                   <p className="text-sm text-gray-700">
//                     Showing{' '}
//                     <span className="font-medium">
//                       {(pagination.page - 1) * pagination.limit + 1}
//                     </span>{' '}
//                     to{' '}
//                     <span className="font-medium">
//                       {Math.min(pagination.page * pagination.limit, pagination.total)}
//                     </span>{' '}
//                     of <span className="font-medium">{pagination.total}</span> results
//                   </p>
//                 </div>
//                 <div>
//                   <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
//                     <button
//                       onClick={() => handlePageChange(pagination.page - 1)}
//                       disabled={pagination.page === 1}
//                       className={`relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 text-sm font-medium ${
//                         pagination.page === 1
//                           ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
//                           : 'bg-white text-gray-500 hover:bg-gray-50'
//                       }`}
//                     >
//                       <span>←</span>
//                     </button>
//                     {[...Array(pagination.pages)].map((_, i) => (
//                       <button
//                         key={i}
//                         onClick={() => handlePageChange(i + 1)}
//                         className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
//                           pagination.page === i + 1
//                             ? 'z-10 bg-purple-50 border-purple-500 text-purple-600'
//                             : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
//                         }`}
//                       >
//                         {i + 1}
//                       </button>
//                     ))}
//                     <button
//                       onClick={() => handlePageChange(pagination.page + 1)}
//                       disabled={pagination.page === pagination.pages}
//                       className={`relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 text-sm font-medium ${
//                         pagination.page === pagination.pages
//                           ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
//                           : 'bg-white text-gray-500 hover:bg-gray-50'
//                       }`}
//                     >
//                       <span>→</span>
//                     </button>
//                   </nav>
//                 </div>
//               </div>
//             </div>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ViewCollegeStudents;