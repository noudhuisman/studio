
"use client";

import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '@/contexts/GameContext';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, addDoc, serverTimestamp, orderBy, query, doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MessageSquare, Send, X, ThumbsUp, Bell, BellOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { useToast } from '@/hooks/use-toast';

export default function Chat({ onClose }: { onClose?: () => void }) {
  const { gameState } = useGame();
  const db = useFirestore();
  const { toast } = useToast();
  const [messageInput, setMessageInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    if (!("Notification" in window)) {
      setNotifPermission('unsupported');
    } else {
      setNotifPermission(Notification.permission);
    }
  }, []);

  const handleRequestPermission = async () => {
    if (!("Notification" in window)) return;
    const permission = await Notification.requestPermission();
    setNotifPermission(permission);
    if (permission === 'granted') {
      toast({ title: "Meldingen ingeschakeld", description: "Je ontvangt nu meldingen bij nieuwe berichten." });
    }
  };

  const chatRef = useMemoFirebase(() => {
    if (!db || !gameState.teamId || !gameState.gameSessionId) return null;
    return query(
      collection(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId, 'chatMessages'),
      orderBy('timestamp', 'asc')
    );
  }, [db, gameState.teamId, gameState.gameSessionId]);

  const { data: messages } = useCollection(chatRef);

  useEffect(() => {
    if (scrollRef.current) {
      const scrollContainer = scrollRef.current.closest('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollHeight,
          behavior: 'smooth'
        });
      }
    }
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim() || !gameState.user || !gameState.teamId || !gameState.gameSessionId || !db) return;

    const chatCol = collection(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId, 'chatMessages');
    const msgData = {
      senderId: gameState.user.uid,
      senderName: gameState.user.displayName || 'Anoniem',
      content: messageInput.trim(),
      timestamp: serverTimestamp(),
      roundNumber: gameState.round,
      likes: []
    };

    addDoc(chatCol, msgData).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: chatCol.path,
        operation: 'create',
        requestResourceData: msgData
      }));
    });

    setMessageInput('');
  };

  const handleToggleLike = (messageId: string, currentLikes: string[] = []) => {
    if (!db || !gameState.teamId || !gameState.gameSessionId || !gameState.user) return;
    
    const msgRef = doc(db, 'teams', gameState.teamId, 'gameSessions', gameState.gameSessionId, 'chatMessages', messageId);
    const myUid = gameState.user.uid;
    const isLiked = currentLikes.includes(myUid);

    updateDoc(msgRef, {
      likes: isLiked ? arrayRemove(myUid) : arrayUnion(myUid)
    }).catch(async (e) => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: msgRef.path,
        operation: 'update',
        requestResourceData: { likes: isLiked ? 'removed' : 'added' }
      }));
    });
  };

  return (
    <Card className="flex flex-col h-full border-l rounded-none shadow-xl bg-background overflow-hidden">
      <CardHeader className="p-4 border-b flex flex-row items-center justify-between shrink-0 bg-card">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <CardTitle className="text-base">Team Chat</CardTitle>
        </div>
        <div className="flex items-center gap-1">
          {notifPermission !== 'unsupported' && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleRequestPermission} 
              className={cn("h-8 w-8", notifPermission === 'granted' ? "text-primary" : "text-muted-foreground")}
              title={notifPermission === 'granted' ? "Meldingen staan aan" : "Meldingen inschakelen"}
            >
              {notifPermission === 'granted' ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            </Button>
          )}
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden p-0 flex flex-col relative">
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-4">
            {messages?.map((msg, idx) => {
              const isMe = msg.senderId === gameState.user?.uid;
              const isSenderChair = msg.senderId === gameState.chairpersonId;
              const likes = msg.likes || [];
              const hasLiked = gameState.user ? likes.includes(gameState.user.uid) : false;

              return (
                <div key={idx} className={cn("flex flex-col gap-1", isMe ? "items-end" : "items-start")}>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      {msg.senderName} {isSenderChair && "(VZ)"}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                       {msg.timestamp?.toDate ? format(msg.timestamp.toDate(), 'HH:mm') : '...'}
                    </span>
                  </div>
                  <div className="relative group">
                    <div className={cn(
                      "px-3 py-2 rounded-2xl text-sm max-w-[240px] shadow-sm break-words",
                      isMe ? "bg-primary text-primary-foreground rounded-tr-none" : "bg-muted rounded-tl-none"
                    )}>
                      {msg.content}
                    </div>
                    
                    <button 
                      onClick={() => handleToggleLike(msg.id, likes)}
                      className={cn(
                        "absolute -bottom-2 flex items-center gap-1 px-1.5 py-0.5 rounded-full border bg-background shadow-sm transition-all hover:scale-110",
                        isMe ? "-left-4" : "-right-4",
                        hasLiked ? "text-primary border-primary/20 bg-primary/5" : "text-muted-foreground border-muted"
                      )}
                    >
                      <ThumbsUp className={cn("h-3 w-3", hasLiked && "fill-current")} />
                      {likes.length > 0 && <span className="text-[10px] font-bold">{likes.length}</span>}
                    </button>
                  </div>
                  <span className="text-[8px] text-muted-foreground/50 mt-1">Ronde {msg.roundNumber}</span>
                </div>
              );
            })}
            <div ref={scrollRef} className="h-px" />
          </div>
        </ScrollArea>
        <form onSubmit={handleSendMessage} className="p-4 border-t flex gap-2 shrink-0 bg-muted/30">
          <Input 
            value={messageInput}
            onChange={(e) => setMessageInput(e.target.value)}
            placeholder="Typ een bericht..."
            className="rounded-full bg-background"
            autoComplete="off"
          />
          <Button type="submit" size="icon" className="rounded-full shrink-0" disabled={!messageInput.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
