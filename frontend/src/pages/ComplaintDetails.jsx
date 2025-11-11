import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import API from '../services/api';
import FeedbackForm from '../components/FeedbackForm';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ComplaintDetails = () => {
	const { id } = useParams();
	const [complaint, setComplaint] = useState(null);
	const [feedback, setFeedback] = useState(null);
	const { user } = useAuth();

	const fetchComplaint = async () => {
		try {
			const { data } = await API.get(`/complaints/${id}`);
			setComplaint(data);
		} catch (err) {
			console.error(err);
		}
	};

	const fetchFeedback = async () => {
		try {
			const { data } = await API.get(`/feedback/complaint/${id}`);
			setFeedback(data);
		} catch (err) {
			console.error(err);
		}
	};

	useEffect(() => {
		fetchComplaint();
		fetchFeedback();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [id]);

	if (!complaint) return <div className="p-4">Loading...</div>;

	return (
		<div className="p-6">
			<h2 className="text-xl font-semibold mb-2">{complaint.title}</h2>
			<p className="mb-3">{complaint.description}</p>
			<div className="mb-4 text-sm text-gray-600">
				<span>Department: {complaint.department || '—'}</span> • <span>Priority: {complaint.priority}</span> • <span>
				{user?.role === 'staff' ? (
					<select className="login-input" value={complaint.status} onChange={async (e) => {
						const newStatus = e.target.value;
						try {
							await API.put(`/complaints/${id}/status`, { status: newStatus });
							setComplaint((prev) => ({ ...prev, status: newStatus }));
							toast.success('Status updated');
						} catch (err) {
							console.error('Failed to update status', err);
							toast.error('Failed to update status');
						}
					}}>
						<option value="Pending">Pending</option>
						<option value="In Progress">In Progress</option>
						<option value="Resolved">Resolved</option>
						<option value="Closed">Closed</option>
						<option value="Rejected">Rejected</option>
					</select>
				) : (
					complaint.status
				)}
				</span>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
				<div>
					<h3 className="font-semibold mb-2">Feedback</h3>
					{feedback ? (
						<div className="border p-3 rounded bg-gray-50">
							<p>Rating: {feedback.rating}</p>
							<p className="text-sm text-gray-700">{feedback.comment}</p>
						</div>
					) : (
						<p className="text-sm text-gray-600">No feedback yet.</p>
					)}
				</div>

				<div>
					<FeedbackForm complaintId={id} onSubmitted={() => fetchFeedback()} />
				</div>
			</div>
		</div>
	);
};

export default ComplaintDetails;
