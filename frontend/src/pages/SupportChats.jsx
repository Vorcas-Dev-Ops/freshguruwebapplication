import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Search, Send, CheckCheck, User, Phone, Mail, ShoppingBag, Truck, MapPin, XCircle, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const SupportChats = () => {
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [partnerDetails, setPartnerDetails] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [socket, setSocket] = useState(null);
  const messagesEndRef = useRef(null);
  const { profile } = useUser();

  const fetchConversations = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/support/admin/conversations');
      const data = await res.json();
      setConversations(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchConversations();
    const newSocket = io('http://localhost:5055');
    setSocket(newSocket);

    newSocket.on('support_message', (msg) => {
      setMessages((prev) => {
        // Only append if it belongs to the currently active chat
        if (activeChat && msg.conversation_id === activeChat.id) {
          return [...prev, msg];
        }
        return prev;
      });
      fetchConversations(); // Update unread counts and last message
    });

    newSocket.on('conversation_created', fetchConversations);
    newSocket.on('conversation_closed', fetchConversations);

    return () => {
      newSocket.disconnect();
    };
  }, [activeChat]);

  const selectChat = async (conv) => {
    setActiveChat(conv);
    try {
      const res = await fetch(`http://localhost:5055/api/support/conversations/${conv.id}/messages`);
      const data = await res.json();
      setMessages(data);

      if (conv.customer_id) {
        try {
          const partnerRes = await fetch(`http://localhost:5055/api/partners/${conv.customer_id}/details`);
          if (partnerRes.ok) {
            const partnerData = await partnerRes.json();
            setPartnerDetails(partnerData.partner);
          } else {
            setPartnerDetails(null);
          }
        } catch(e) { console.error('Failed to fetch partner details', e); setPartnerDetails(null); }

        try {
          const ordersRes = await fetch('http://localhost:5055/api/orders');
          const allOrders = await ordersRes.json();
          const filteredOrders = allOrders.filter(o => String(o.customer_id) === String(conv.customer_id)).slice(0, 5);
          setCustomerOrders(filteredOrders);
        } catch(e) { console.error('Failed to fetch orders for chat', e); }
      } else {
        setCustomerOrders([]);
        setPartnerDetails(null);
      }
      
      if (conv.unread_count > 0) {
        await fetch('http://localhost:5055/api/support/messages/read', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ conversationId: conv.id, readerType: 'ADMIN' })
        });
        fetchConversations();
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    try {
      const res = await fetch('http://localhost:5055/api/support/admin/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeChat.id,
          adminId: profile?.id || 'admin-1',
          message: newMessage
        })
      });
      if (res.ok) {
        setNewMessage('');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const closeConversation = async () => {
    if (!activeChat) return;
    try {
      await fetch(`http://localhost:5055/api/support/admin/${activeChat.id}/close`, {
        method: 'PUT'
      });
      setActiveChat(null);
      fetchConversations();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex h-[calc(100vh-64px)] bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
      
      {/* LEFT PANEL: Conversation List */}
      <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
            Support Chats
          </h2>
          <div className="mt-4 relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search customers..." 
              className="w-full pl-9 pr-4 py-2 bg-gray-100 dark:bg-gray-700 border-none rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map(conv => (
            <div 
              key={conv.id} 
              onClick={() => selectChat(conv)}
              className={`p-4 border-b border-gray-100 dark:border-gray-700/50 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${activeChat?.id === conv.id ? 'bg-emerald-50 dark:bg-emerald-900/20' : ''}`}
            >
              <div className="flex justify-between items-start mb-1">
                <span className="font-semibold text-gray-900 dark:text-white truncate pr-2">{conv.customer_name || 'Unknown'}</span>
                <span className="text-[10px] text-gray-500 whitespace-nowrap">
                  {new Date(conv.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500 dark:text-gray-400 truncate pr-2">
                  {conv.last_message || 'No messages yet'}
                </span>
                {conv.unread_count > 0 && conv.status === 'OPEN' && (
                  <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {conv.unread_count}
                  </span>
                )}
              </div>
              {conv.status === 'CLOSED' && (
                <span className="inline-block mt-2 px-2 py-0.5 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-[10px] rounded-full uppercase tracking-wider font-bold">
                  Closed
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* MIDDLE PANEL: Chat Window */}
      <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-900">
        {activeChat ? (
          <>
            <div className="p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center shadow-sm z-10">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white">{activeChat.customer_name}</h3>
                <p className="text-xs text-gray-500">
                  {activeChat.status === 'OPEN' ? (
                    <span className="text-emerald-500 flex items-center"><span className="w-2 h-2 bg-emerald-500 rounded-full mr-1"></span> Active Chat</span>
                  ) : (
                    <span className="text-gray-500 flex items-center"><span className="w-2 h-2 bg-gray-400 rounded-full mr-1"></span> Closed</span>
                  )}
                </p>
              </div>
              {activeChat.status === 'OPEN' && (
                <button 
                  onClick={closeConversation}
                  className="px-3 py-1.5 bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 rounded-lg text-sm font-medium transition-colors flex items-center"
                >
                  <XCircle className="w-4 h-4 mr-1.5" />
                  Close Chat
                </button>
              )}
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((msg, idx) => {
                const isAdmin = msg.sender_type === 'ADMIN';
                return (
                  <div key={idx} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] rounded-2xl px-4 py-2 shadow-sm ${isAdmin ? 'bg-emerald-600 text-white rounded-tr-sm' : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white rounded-tl-sm border border-gray-200 dark:border-gray-700'}`}>
                      <p className="text-sm">{msg.message}</p>
                      <div className={`text-[10px] mt-1 flex items-center justify-end ${isAdmin ? 'text-emerald-100' : 'text-gray-400'}`}>
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {isAdmin && <CheckCheck className="w-3 h-3 ml-1" />}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {activeChat.status === 'OPEN' ? (
              <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
                <form onSubmit={sendMessage} className="flex space-x-2">
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type your reply..." 
                    className="flex-1 bg-gray-100 dark:bg-gray-700 border-none rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none text-gray-900 dark:text-white"
                  />
                  <button 
                    type="submit"
                    disabled={!newMessage.trim()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl p-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-4 bg-gray-100 dark:bg-gray-800/50 border-t border-gray-200 dark:border-gray-700 text-center text-sm text-gray-500">
                This conversation is closed.
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <MessageCircle className="w-16 h-16 mb-4 opacity-20" />
            <p>Select a conversation to start chatting</p>
          </div>
        )}
      </div>

      {/* RIGHT PANEL: Customer Info */}
      <div className="w-72 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 p-6 overflow-y-auto">
        {activeChat ? (
          <div>
            <div className="text-center mb-6">
              <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 rounded-full mx-auto flex items-center justify-center mb-3">
                <User className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
              </div>
              <h3 className="font-bold text-lg text-gray-900 dark:text-white">{activeChat.customer_name}</h3>
            </div>
            
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Contact Info</h4>
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-300 mb-2">
                  <Phone className="w-4 h-4 mr-2 text-gray-400" /> {partnerDetails?.phone || activeChat.customer_phone || 'N/A'}
                </div>
                <div className="flex items-center text-sm text-gray-600 dark:text-gray-300 mb-2">
                  <Mail className="w-4 h-4 mr-2 text-gray-400" /> {partnerDetails?.email || activeChat.customer_email || 'N/A'}
                </div>
                <div className="flex items-start text-sm text-gray-600 dark:text-gray-300 mb-4">
                  <MapPin className="w-4 h-4 mr-2 text-gray-400 shrink-0 mt-0.5" /> 
                  <span>{partnerDetails?.location || 'Address not available'}</span>
                </div>
                {partnerDetails && (
                  <Link 
                    to={`/partners/${partnerDetails.id}`}
                    className="flex justify-center w-full py-2 bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 rounded-lg text-sm font-semibold transition-colors mt-2"
                  >
                    View Partner Profile
                  </Link>
                )}
              </div>

              {activeChat.active_order_id && (
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Active Order</h4>
                  <div className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                    <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-medium text-sm mb-1">
                      <ShoppingBag className="w-4 h-4 mr-1.5" />
                      {activeChat.active_order_id}
                    </div>
                  </div>
                </div>
              )}

              {customerOrders.length > 0 && (
                <div className="pt-4 border-t border-gray-100 dark:border-gray-700 mt-4">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Recent Orders</h4>
                  <div className="space-y-2">
                    {customerOrders.map(order => (
                      <div key={order.id} className="bg-gray-50 dark:bg-gray-700/30 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-bold text-gray-900 dark:text-white">{order.order_id}</span>
                          <span className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-medium px-2 py-0.5 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                            {order.status}
                          </span>
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                            ₹{parseFloat(order.total_amount || 0).toFixed(2)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1 truncate">
                          {order.items_summary}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400 text-sm text-center px-4">
            Customer details will appear here
          </div>
        )}
      </div>

    </div>
  );
};

export default SupportChats;
